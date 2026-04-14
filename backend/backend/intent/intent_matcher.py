"""
backend/intent/intent_matcher.py

Intent detection using cosine similarity against pre-loaded intent embeddings.

Runs BEFORE vector retrieval to:
  1. Classify the user's query into a known intent category
  2. Allow downstream retrieval to apply intent-based metadata filters
  3. Help the LLM understand query context

Intent data is loaded from query_intents.json — it is NEVER stored in ChromaDB.
"""

import logging
from dataclasses import dataclass
from typing import List, Optional

import numpy as np
from sentence_transformers import SentenceTransformer

from backend.config import EMBEDDING_MODEL_NAME, EMBEDDING_DEVICE

logger = logging.getLogger(__name__)


@dataclass
class IntentMatch:
    """Result of intent classification."""
    intent_label: str
    confidence: float          # cosine similarity [0, 1]
    description: str
    example_queries: List[str]
    keywords: List[str]
    is_confident: bool         # True if confidence >= threshold


class IntentMatcher:
    """
    Lightweight semantic intent classifier.

    Design:
    - Uses the SAME embedding model as the retrieval pipeline (no extra model load)
    - Embeds all intent descriptions + example_queries at init time
    - At query time: embed query → cosine similarity → return best match

    The intent label is then passed to ChromaDB as a metadata hint
    (soft filter — not a hard constraint).
    """

    CONFIDENCE_THRESHOLD = 0.45  # Below this → "general_legal_query"
    FALLBACK_INTENT = "general_legal_query"

    def __init__(
        self,
        intent_documents: List,           # List[Document] from IngestPipeline
        encoder: Optional[SentenceTransformer] = None,
    ):
        self.encoder = encoder or SentenceTransformer(
            EMBEDDING_MODEL_NAME, device=EMBEDDING_DEVICE
        )
        self._intents: List[dict] = []
        self._intent_embeddings: Optional[np.ndarray] = None

        if intent_documents:
            self._load_intents(intent_documents)
        else:
            logger.warning("No intent documents provided. Matcher will return fallback intent.")

    def _load_intents(self, docs) -> None:
        """Pre-compute embeddings for all intent documents."""
        texts_to_embed = []
        for doc in docs:
            meta = doc.metadata
            intent_label = meta.get("intent", "unknown")
            example_queries = meta.get("example_queries", [])

            # Embed intent description + all example queries concatenated
            combined = doc.page_content
            if example_queries:
                combined += " " + " ".join(example_queries)

            self._intents.append({
                "intent_label": intent_label,
                "description": doc.page_content,
                "example_queries": example_queries,
                "keywords": meta.get("keywords", []),
            })
            texts_to_embed.append(combined)

        embeddings = self.encoder.encode(texts_to_embed, normalize_embeddings=True)
        self._intent_embeddings = np.array(embeddings)
        logger.info(f"IntentMatcher loaded {len(self._intents)} intents.")

    def match(self, query: str) -> IntentMatch:
        """
        Classify a user query into the best-matching intent.

        Args:
            query: Raw user query string.

        Returns:
            IntentMatch with label, confidence, and metadata.
        """
        if self._intent_embeddings is None or len(self._intents) == 0:
            return self._fallback_match()

        query_embedding = self.encoder.encode([query], normalize_embeddings=True)
        # Cosine similarity (embeddings are already L2-normalised)
        similarities = (self._intent_embeddings @ query_embedding.T).flatten()
        best_idx = int(np.argmax(similarities))
        best_score = float(similarities[best_idx])

        if best_score < self.CONFIDENCE_THRESHOLD:
            logger.debug(
                f"Low intent confidence ({best_score:.3f}) → fallback intent."
            )
            return self._fallback_match(confidence=best_score)

        intent_data = self._intents[best_idx]
        logger.debug(
            f"Intent matched: '{intent_data['intent_label']}' "
            f"(confidence={best_score:.3f})"
        )
        return IntentMatch(
            intent_label=intent_data["intent_label"],
            confidence=best_score,
            description=intent_data["description"],
            example_queries=intent_data["example_queries"],
            keywords=intent_data["keywords"],
            is_confident=True,
        )

    def _fallback_match(self, confidence: float = 0.0) -> IntentMatch:
        return IntentMatch(
            intent_label=self.FALLBACK_INTENT,
            confidence=confidence,
            description="General legal query — no specific intent detected.",
            example_queries=[],
            keywords=[],
            is_confident=False,
        )

    def get_all_intents(self) -> List[str]:
        """Return list of all known intent labels."""
        return [i["intent_label"] for i in self._intents]
