"""
backend/retrieval/retrieval_pipeline.py

Hybrid retrieval pipeline:

  Step 1 → Intent-based metadata filtering (from IntentMatcher result)
  Step 2 → Vector similarity search in ChromaDB
  Step 3 → Cross-encoder reranking for final ordering

Priority ordering of results:
  1. law        (authoritative, always returned first)
  2. real_case  (citeable precedent)
  3. scenario   (illustrative only)
"""

import logging
from dataclasses import dataclass
from typing import List, Optional, Dict, Any

from sentence_transformers import CrossEncoder

from backend.config import (
    TOP_K_RETRIEVAL,
    TOP_K_RERANK,
    RERANKER_MODEL_NAME,
    TYPE_PRIORITY,
)
from backend.vectordb.chroma_store import ChromaStore
from backend.intent.intent_matcher import IntentMatch

logger = logging.getLogger(__name__)


@dataclass
class RetrievedDocument:
    """Enriched retrieval result with reranking score and source priority."""
    id: str
    content: str
    metadata: Dict[str, Any]
    vector_distance: float       # Cosine distance from ChromaDB (lower = better)
    rerank_score: float          # Cross-encoder score (higher = better)
    type_priority: int           # 1=law, 2=real_case, 3=scenario
    final_rank: int              # Final position after all sorting

    @property
    def doc_type(self) -> str:
        return self.metadata.get("type", "unknown")

    @property
    def is_real_case(self) -> bool:
        return bool(self.metadata.get("is_real_case", False))

    def to_context_block(self) -> str:
        """Format document as an LLM context block with metadata labels."""
        lines = [
            f"[SOURCE TYPE: {self.doc_type.upper()}]",
            f"[IS REAL CASE: {self.is_real_case}]",
        ]
        section = self.metadata.get("section", "")
        if section:
            lines.append(f"[SECTION: {section}]")
        severity = self.metadata.get("severity", "")
        if severity:
            lines.append(f"[SEVERITY: {severity}]")
        lines.append("")
        lines.append(self.content)
        return "\n".join(lines)


class RetrievalPipeline:
    """
    Orchestrates the two-stage hybrid retrieval process.

    Stage 1: ChromaDB vector search with optional intent-based metadata filter
    Stage 2: Cross-encoder reranking + type-priority sorting
    """

    def __init__(
        self,
        chroma_store: Optional[ChromaStore] = None,
        reranker_model: Optional[str] = None,
    ):
        self.chroma = chroma_store or ChromaStore()

        reranker_name = reranker_model or RERANKER_MODEL_NAME
        logger.info(f"Loading cross-encoder reranker: {reranker_name}")
        self.reranker = CrossEncoder(reranker_name)

    def retrieve(
        self,
        query: str,
        intent_match: Optional[IntentMatch] = None,
        top_k: int = TOP_K_RETRIEVAL,
        top_k_final: int = TOP_K_RERANK,
        force_filter: Optional[Dict[str, Any]] = None,
    ) -> List[RetrievedDocument]:
        """
        Full hybrid retrieval for a query.

        Args:
            query:        User query text.
            intent_match: Output from IntentMatcher (used for soft filtering).
            top_k:        Candidates to fetch from ChromaDB.
            top_k_final:  Documents to return after reranking.
            force_filter: Override metadata filter (for testing/direct calls).

        Returns:
            Ranked list of RetrievedDocument objects.
        """
        # ── Stage 1: Build metadata filter ───────────────────────────────────
        where_filter = force_filter or self._build_intent_filter(intent_match)

        logger.debug(f"ChromaDB filter: {where_filter}")
        raw_results = self.chroma.query(
            query_text=query,
            top_k=top_k,
            where_filter=where_filter,
        )

        # If filtered search returned too few results, fall back to unfiltered
        if len(raw_results) < 3 and where_filter:
            logger.debug("Filtered results sparse — falling back to unfiltered search.")
            raw_results = self.chroma.query(query_text=query, top_k=top_k)

        if not raw_results:
            logger.warning("No results returned from ChromaDB.")
            return []

        # ── Stage 2: Cross-encoder reranking ──────────────────────────────────
        pairs = [(query, r["content"]) for r in raw_results]
        rerank_scores = self.reranker.predict(pairs).tolist()

        # Attach rerank scores to results
        enriched = []
        for result, score in zip(raw_results, rerank_scores):
            doc_type = result["metadata"].get("type", "scenario")
            enriched.append(RetrievedDocument(
                id=result["id"],
                content=result["content"],
                metadata=result["metadata"],
                vector_distance=result["distance"],
                rerank_score=float(score),
                type_priority=TYPE_PRIORITY.get(doc_type, 99),
                final_rank=0,  # assigned below
            ))

        # ── Stage 3: Sort by (type_priority ASC, rerank_score DESC) ───────────
        enriched.sort(key=lambda d: (d.type_priority, -d.rerank_score))

        # Assign final ranks
        for i, doc in enumerate(enriched):
            doc.final_rank = i + 1

        top_docs = enriched[:top_k_final]
        logger.info(
            f"Retrieved {len(top_docs)} documents | "
            f"types: {[d.doc_type for d in top_docs]}"
        )
        return top_docs

    def _build_intent_filter(
        self, intent_match: Optional[IntentMatch]
    ) -> Optional[Dict[str, Any]]:
        """
        Build a ChromaDB metadata filter based on intent classification.

        - If no intent or low confidence → no filter (broad search)
        - If intent has associated keywords → filter by them
        - Always exclude raw "intent" type docs from retrieval results
        """
        if not intent_match or not intent_match.is_confident:
            # Exclude intent-type docs (those are only for classification)
            return {"type": {"$ne": "intent"}}

        # Use intent label as a soft keyword hint
        # ChromaDB filter: type must not be "intent"
        # (keyword filtering is done post-hoc via reranker, not here,
        #  to avoid over-constraining the vector search)
        return {"type": {"$ne": "intent"}}

    def build_context_string(self, docs: List[RetrievedDocument]) -> str:
        """
        Format retrieved documents into a single context string for LLM injection.
        Laws first, then cases, then scenarios — separated by dividers.
        """
        sections = {
            "law": [],
            "real_case": [],
            "scenario": [],
        }
        for doc in docs:
            bucket = sections.get(doc.doc_type, sections["scenario"])
            bucket.append(doc.to_context_block())

        parts = []
        if sections["law"]:
            parts.append("=== APPLICABLE LAWS ===\n" + "\n\n".join(sections["law"]))
        if sections["real_case"]:
            parts.append("=== REAL CASES ===\n" + "\n\n".join(sections["real_case"]))
        if sections["scenario"]:
            parts.append("=== SIMILAR SCENARIOS ===\n" + "\n\n".join(sections["scenario"]))

        return "\n\n".join(parts)
