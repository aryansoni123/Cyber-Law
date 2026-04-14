"""
backend/ingestion/ingest_pipeline.py

Orchestrates the full ingestion workflow:
  1. Load all data sources (JSON + PDFs)
  2. Validate documents
  3. Generate embeddings
  4. Store in ChromaDB
  5. Log ingestion stats to SQLite

Usage:
    pipeline = IngestPipeline()
    pipeline.run()
"""

import logging
import time
from pathlib import Path
from typing import List, Optional

from backend.config import (
    LEGAL_SECTIONS_PATH,
    IPC_SECTIONS_PATH,
    LEGAL_CASES_PATH,
    QUERY_INTENTS_PATH,
)
from backend.schemas.document import Document
from backend.ingestion.document_loader import DocumentLoader
from backend.ingestion.json_loader import JSONLoader
from backend.ingestion.pdf_loader import PDFLoader
from backend.vectordb.chroma_store import ChromaStore
from backend.db.sqlite_manager import SQLiteManager

logger = logging.getLogger(__name__)


class IngestPipeline:
    """
    Full ingestion pipeline. Idempotent — re-running will upsert documents.
    """

    def __init__(
        self,
        chroma_store: Optional[ChromaStore] = None,
        sqlite_manager: Optional[SQLiteManager] = None,
    ):
        self.chroma = chroma_store or ChromaStore()
        self.db = sqlite_manager or SQLiteManager()

    def run(self) -> dict:
        """
        Run the full ingestion pipeline.
        Returns a summary dict with counts per source.
        """
        start = time.time()
        summary = {}

        # ── JSON Sources ──────────────────────────────────────────────────────
        json_sources = [
            (LEGAL_SECTIONS_PATH, "law",    "legal_sections"),
            (IPC_SECTIONS_PATH,   "law",    "ipc_sections"),
            (LEGAL_CASES_PATH,    "case",   "legal_cases"),
            # query_intents loaded separately — NOT into main vector store
        ]

        for path, dataset_type, label in json_sources:
            if not path.exists():
                logger.warning(f"Data file not found, skipping: {path}")
                summary[label] = 0
                continue

            docs = JSONLoader(path, dataset_type=dataset_type).load()
            self._store_documents(docs)
            summary[label] = len(docs)
            logger.info(f"[{label}] Ingested {len(docs)} documents.")

        elapsed = round(time.time() - start, 2)
        summary["duration_seconds"] = elapsed
        summary["total_documents"] = sum(
            v for k, v in summary.items() if k != "duration_seconds"
        )

        self.db.log_ingestion(summary)
        logger.info(f"Ingestion complete in {elapsed}s. Summary: {summary}")
        return summary

    def ingest_pdf(
        self,
        pdf_path: Path,
        doc_type: str = "law",
        metadata_overrides: Optional[dict] = None,
    ) -> int:
        """
        Ingest a single PDF file on demand.
        Returns number of documents ingested.
        """
        loader = PDFLoader(
            source_path=pdf_path,
            doc_type=doc_type,
            metadata_overrides=metadata_overrides,
        )
        docs = loader.load()
        self._store_documents(docs)
        logger.info(f"PDF ingested: {pdf_path.name} → {len(docs)} chunks")
        return len(docs)

    def _store_documents(self, docs: List[Document]) -> None:
        """Validate and upsert documents into ChromaDB."""
        valid = [d for d in docs if d.validate_metadata()]
        if len(valid) < len(docs):
            logger.warning(
                f"Dropped {len(docs) - len(valid)} docs with invalid metadata."
            )
        if valid:
            self.chroma.upsert_documents(valid)

    def get_intent_documents(self) -> List[Document]:
        """
        Load query_intents.json WITHOUT storing in vector DB.
        Used exclusively by the IntentMatcher module.
        """
        if not QUERY_INTENTS_PATH.exists():
            logger.warning("query_intents.json not found.")
            return []
        return JSONLoader(QUERY_INTENTS_PATH, dataset_type="intent").load()
