"""
backend/db/sqlite_manager.py

SQLite layer for:
  - Query history logging
  - Ingestion event logs
  - Optional intent→section mappings
  - Session tracking

Schema is auto-created on first run (no migrations needed for dev).
"""

import sqlite3
import json
import logging
import time
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.config import SQLITE_DB_PATH

logger = logging.getLogger(__name__)


class SQLiteManager:
    """
    Thread-safe SQLite manager using context-managed connections.

    Tables:
      query_logs      — every user query + LLM response
      ingestion_logs  — ingestion run summaries
      intent_mappings — optional static intent→section hints
    """

    def __init__(self, db_path: Optional[Path] = None):
        self.db_path = db_path or SQLITE_DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    @contextmanager
    def _connect(self):
        """Yield a connection with WAL mode and row_factory set."""
        conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys=ON")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    # ─── Schema Init ──────────────────────────────────────────────────────────

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS query_logs (
                    id            TEXT PRIMARY KEY,
                    session_id    TEXT,
                    user_id       TEXT,
                    query         TEXT NOT NULL,
                    intent_label  TEXT,
                    intent_conf   REAL,
                    retrieved_ids TEXT,        -- JSON array of doc IDs
                    llm_response  TEXT,
                    duration_ms   INTEGER,
                    created_at    REAL NOT NULL
                );

                CREATE TABLE IF NOT EXISTS ingestion_logs (
                    id            TEXT PRIMARY KEY,
                    summary       TEXT NOT NULL,  -- JSON dict
                    created_at    REAL NOT NULL
                );

                CREATE TABLE IF NOT EXISTS intent_mappings (
                    intent_label  TEXT PRIMARY KEY,
                    section_hints TEXT,            -- JSON array of section IDs
                    priority      INTEGER DEFAULT 5,
                    updated_at    REAL NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_query_logs_session
                    ON query_logs(session_id);
                CREATE INDEX IF NOT EXISTS idx_query_logs_created
                    ON query_logs(created_at);
            """)
        logger.debug("SQLite schema initialised.")

    # ─── Query Logging ────────────────────────────────────────────────────────

    def log_query(
        self,
        query: str,
        llm_response: str,
        intent_label: str = "",
        intent_confidence: float = 0.0,
        retrieved_doc_ids: Optional[List[str]] = None,
        duration_ms: int = 0,
        session_id: Optional[str] = None,
        user_id: Optional[str] = None,
    ) -> str:
        """
        Log a completed query + response.
        Returns the generated log entry ID.
        """
        log_id = uuid.uuid4().hex
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO query_logs
                  (id, session_id, user_id, query, intent_label, intent_conf,
                   retrieved_ids, llm_response, duration_ms, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    log_id,
                    session_id or "",
                    user_id or "anonymous",
                    query,
                    intent_label,
                    intent_confidence,
                    json.dumps(retrieved_doc_ids or []),
                    llm_response,
                    duration_ms,
                    time.time(),
                ),
            )
        logger.debug(f"Query logged: id={log_id}")
        return log_id

    def get_query_history(
        self,
        session_id: Optional[str] = None,
        limit: int = 20,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        """Retrieve paginated query history, optionally filtered by session."""
        with self._connect() as conn:
            if session_id:
                rows = conn.execute(
                    """
                    SELECT * FROM query_logs
                    WHERE session_id = ?
                    ORDER BY created_at DESC
                    LIMIT ? OFFSET ?
                    """,
                    (session_id, limit, offset),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT * FROM query_logs
                    ORDER BY created_at DESC
                    LIMIT ? OFFSET ?
                    """,
                    (limit, offset),
                ).fetchall()

        return [self._row_to_dict(r) for r in rows]

    # ─── Ingestion Logging ────────────────────────────────────────────────────

    def log_ingestion(self, summary: Dict[str, Any]) -> str:
        """Log an ingestion pipeline run summary."""
        log_id = uuid.uuid4().hex
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO ingestion_logs (id, summary, created_at) VALUES (?, ?, ?)",
                (log_id, json.dumps(summary), time.time()),
            )
        logger.info(f"Ingestion logged: id={log_id}")
        return log_id

    def get_ingestion_history(self, limit: int = 10) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM ingestion_logs ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [self._row_to_dict(r) for r in rows]

    # ─── Intent Mappings ─────────────────────────────────────────────────────

    def upsert_intent_mapping(
        self, intent_label: str, section_hints: List[str], priority: int = 5
    ) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO intent_mappings (intent_label, section_hints, priority, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(intent_label) DO UPDATE SET
                  section_hints = excluded.section_hints,
                  priority = excluded.priority,
                  updated_at = excluded.updated_at
                """,
                (intent_label, json.dumps(section_hints), priority, time.time()),
            )

    def get_intent_mapping(self, intent_label: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM intent_mappings WHERE intent_label = ?",
                (intent_label,),
            ).fetchone()
        return self._row_to_dict(row) if row else None

    # ─── Stats ────────────────────────────────────────────────────────────────

    def get_stats(self) -> Dict[str, Any]:
        with self._connect() as conn:
            total_queries = conn.execute(
                "SELECT COUNT(*) FROM query_logs"
            ).fetchone()[0]
            total_ingestions = conn.execute(
                "SELECT COUNT(*) FROM ingestion_logs"
            ).fetchone()[0]
            avg_duration = conn.execute(
                "SELECT AVG(duration_ms) FROM query_logs"
            ).fetchone()[0]
        return {
            "total_queries": total_queries,
            "total_ingestions": total_ingestions,
            "avg_query_duration_ms": round(avg_duration or 0, 2),
        }

    # ─── Helpers ──────────────────────────────────────────────────────────────

    @staticmethod
    def _row_to_dict(row) -> Dict[str, Any]:
        d = dict(row)
        # Decode JSON fields
        for field in ("retrieved_ids", "summary", "section_hints"):
            if field in d and isinstance(d[field], str):
                try:
                    d[field] = json.loads(d[field])
                except (json.JSONDecodeError, TypeError):
                    pass
        return d
