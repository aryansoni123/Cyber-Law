"""
backend/rag_service.py

The top-level RAG service that the API layer calls.
Orchestrates: IntentMatcher → RetrievalPipeline → GeminiClient → SQLiteManager

This is the ONLY entry point the API layer should use.
It hides all internal complexity behind a single `query()` coroutine.
"""

import logging
import time
from dataclasses import dataclass, field
from typing import List, Optional, AsyncIterator

from backend.config import TOP_K_RERANK
from backend.vectordb.chroma_store import ChromaStore
from backend.intent.intent_matcher import IntentMatcher, IntentMatch
from backend.retrieval.retrieval_pipeline import RetrievalPipeline, RetrievedDocument
from backend.llm.gemini_client import GeminiClient
from backend.db.sqlite_manager import SQLiteManager
from backend.ingestion.ingest_pipeline import IngestPipeline

logger = logging.getLogger(__name__)


@dataclass
class RAGResponse:
    """
    Structured response returned to the API layer.
    All fields are serialisable (no internal objects).
    """
    answer: str
    intent_label: str
    intent_confidence: float
    sources: List[dict]         # Simplified metadata of retrieved docs
    query_log_id: str
    duration_ms: int
    model: str = "gemini"

    def to_dict(self) -> dict:
        return {
            "answer": self.answer,
            "intent": {
                "label": self.intent_label,
                "confidence": round(self.intent_confidence, 4),
            },
            "sources": self.sources,
            "meta": {
                "query_log_id": self.query_log_id,
                "duration_ms": self.duration_ms,
                "model": self.model,
            },
        }


class RAGService:
    """
    Singleton-style service that holds all backend components.
    Initialise once at app startup; call `query()` per user request.

    Usage (from API layer):
        rag = RAGService()
        response = await rag.query(query_text, session_id, user_id)
    """

    def __init__(self):
        logger.info("Initialising RAG Service components...")
        t0 = time.time()

        self.chroma = ChromaStore()
        self.sqlite = SQLiteManager()
        self.retrieval = RetrievalPipeline(chroma_store=self.chroma)
        self.llm = GeminiClient()

        # Load intent documents (not stored in ChromaDB)
        pipeline = IngestPipeline(
            chroma_store=self.chroma, sqlite_manager=self.sqlite
        )
        intent_docs = pipeline.get_intent_documents()
        self.intent_matcher = IntentMatcher(
            intent_documents=intent_docs,
            encoder=self.chroma.encoder,
        )

        logger.info(
            f"RAG Service ready in {round(time.time() - t0, 2)}s | "
            f"Docs in store: {self.chroma.count()}"
        )

    async def query(
        self,
        query_text: str,
        session_id: Optional[str] = None,
        user_id: Optional[str] = None,
        top_k: int = TOP_K_RERANK,
    ) -> RAGResponse:
        """
        Full async RAG query pipeline.

        Flow:
          1. Intent detection
          2. Hybrid retrieval (ChromaDB + reranking)
          3. Context formatting
          4. LLM generation (Gemini)
          5. SQLite logging
          6. Return structured RAGResponse

        Args:
            query_text:  The user's question.
            session_id:  Optional session identifier for history grouping.
            user_id:     Optional user ID (from auth layer).
            top_k:       Number of documents to include in context.

        Returns:
            RAGResponse with answer, sources, intent, and meta.
        """
        start_ms = time.time()

        # ── Step 1: Intent Detection ──────────────────────────────────────────
        intent: IntentMatch = self.intent_matcher.match(query_text)
        logger.info(
            f"Intent: '{intent.intent_label}' (confidence={intent.confidence:.3f})"
        )

        # ── Step 2: Hybrid Retrieval ──────────────────────────────────────────
        retrieved_docs: List[RetrievedDocument] = self.retrieval.retrieve(
            query=query_text,
            intent_match=intent,
            top_k_final=top_k,
        )

        if not retrieved_docs:
            logger.warning("No documents retrieved — returning empty context answer.")
            answer = (
                "I could not find relevant legal provisions for your query in my "
                "knowledge base. Please consult a licensed cyber law advocate."
            )
            log_id = self.sqlite.log_query(
                query=query_text,
                llm_response=answer,
                intent_label=intent.intent_label,
                intent_confidence=intent.confidence,
                retrieved_doc_ids=[],
                duration_ms=int((time.time() - start_ms) * 1000),
                session_id=session_id,
                user_id=user_id,
            )
            return RAGResponse(
                answer=answer,
                intent_label=intent.intent_label,
                intent_confidence=intent.confidence,
                sources=[],
                query_log_id=log_id,
                duration_ms=int((time.time() - start_ms) * 1000),
            )

        # ── Step 3: Build Context ─────────────────────────────────────────────
        context_str = self.retrieval.build_context_string(retrieved_docs)

        # ── Step 4: LLM Generation ────────────────────────────────────────────
        answer = await self.llm.agenerate(
            query=query_text,
            context=context_str,
            intent_label=intent.intent_label,
        )

        # ── Step 5: Logging ───────────────────────────────────────────────────
        duration_ms = int((time.time() - start_ms) * 1000)
        log_id = self.sqlite.log_query(
            query=query_text,
            llm_response=answer,
            intent_label=intent.intent_label,
            intent_confidence=intent.confidence,
            retrieved_doc_ids=[d.id for d in retrieved_docs],
            duration_ms=duration_ms,
            session_id=session_id,
            user_id=user_id,
        )

        # ── Step 6: Build response ────────────────────────────────────────────
        sources = [
            {
                "id": doc.id,
                "type": doc.doc_type,
                "is_real_case": doc.is_real_case,
                "section": doc.metadata.get("section", ""),
                "severity": doc.metadata.get("severity", ""),
                "rerank_score": round(doc.rerank_score, 4),
                "rank": doc.final_rank,
            }
            for doc in retrieved_docs
        ]

        logger.info(
            f"Query complete | duration={duration_ms}ms | "
            f"sources={len(sources)} | log_id={log_id}"
        )

        return RAGResponse(
            answer=answer,
            intent_label=intent.intent_label,
            intent_confidence=intent.confidence,
            sources=sources,
            query_log_id=log_id,
            duration_ms=duration_ms,
            model=self.llm.model_name,
        )

    async def stream_query(
        self,
        query_text: str,
        session_id: Optional[str] = None,
        user_id: Optional[str] = None,
    ) -> AsyncIterator[str]:
        """
        Streaming variant — yields LLM text chunks.
        Used for SSE (Server-Sent Events) in the API layer.
        """
        intent = self.intent_matcher.match(query_text)
        retrieved_docs = self.retrieval.retrieve(
            query=query_text, intent_match=intent
        )
        context_str = self.retrieval.build_context_string(retrieved_docs)

        async for chunk in self.llm.astream(
            query=query_text,
            context=context_str,
            intent_label=intent.intent_label,
        ):
            yield chunk

    def get_health(self) -> dict:
        """Return component-level health status."""
        return {
            "status": "ok",
            "components": {
                "chromadb": {
                    "status": "ok",
                    "document_count": self.chroma.count(),
                },
                "sqlite": {
                    "status": "ok",
                    **self.sqlite.get_stats(),
                },
                "intent_matcher": {
                    "status": "ok",
                    "intent_count": len(self.intent_matcher.get_all_intents()),
                },
                "llm": {
                    "status": "ok",
                    "model": self.llm.model_name,
                },
            },
        }
