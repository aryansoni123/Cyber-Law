"""
backend/vectordb/chroma_store.py

ChromaDB wrapper with:
  - HuggingFace embedding model integration
  - Upsert / query / metadata filter operations
  - Collection-level stats
"""

import logging
from typing import List, Optional, Dict, Any

import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer

from backend.config import (
    CHROMA_PERSIST_DIR,
    CHROMA_COLLECTION_NAME,
    EMBEDDING_MODEL_NAME,
    EMBEDDING_DEVICE,
    TOP_K_RETRIEVAL,
)
from backend.schemas.document import Document

logger = logging.getLogger(__name__)


class ChromaStore:
    """
    Manages all interactions with the ChromaDB vector database.

    Key design decisions:
    - Embeddings are generated HERE (not by ChromaDB's built-in embedder)
      so we have full control over the HuggingFace model.
    - Documents are upserted (not just added), making ingestion idempotent.
    - Metadata is stored as flat key-value pairs; lists are JSON-serialised.
    """

    def __init__(
        self,
        persist_dir: Optional[str] = None,
        collection_name: Optional[str] = None,
        embedding_model: Optional[str] = None,
    ):
        self.persist_dir = persist_dir or str(CHROMA_PERSIST_DIR)
        self.collection_name = collection_name or CHROMA_COLLECTION_NAME
        self.embedding_model_name = embedding_model or EMBEDDING_MODEL_NAME

        logger.info(f"Loading embedding model: {self.embedding_model_name}")
        self.encoder = SentenceTransformer(
            self.embedding_model_name, device=EMBEDDING_DEVICE
        )

        self.client = chromadb.PersistentClient(
            path=self.persist_dir,
            settings=Settings(anonymized_telemetry=False),
        )
        self.collection = self.client.get_or_create_collection(
            name=self.collection_name,
            metadata={"hnsw:space": "cosine"},
        )
        logger.info(
            f"ChromaDB ready. Collection '{self.collection_name}' "
            f"has {self.collection.count()} documents."
        )

    # ─── Write ────────────────────────────────────────────────────────────────

    def upsert_documents(self, documents: List[Document]) -> None:
        """
        Embed and upsert a list of Documents into ChromaDB.
        Uses doc_id as the unique key — safe to call multiple times.
        """
        if not documents:
            return

        texts = [doc.page_content for doc in documents]
        embeddings = self.encoder.encode(
            texts, show_progress_bar=True, batch_size=32
        ).tolist()

        ids = [doc.doc_id or f"doc_{i}" for i, doc in enumerate(documents)]
        metadatas = [self._serialise_metadata(doc.metadata) for doc in documents]

        self.collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
        )
        logger.info(f"Upserted {len(documents)} documents into ChromaDB.")

    # ─── Query ────────────────────────────────────────────────────────────────

    def query(
        self,
        query_text: str,
        top_k: int = TOP_K_RETRIEVAL,
        where_filter: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Embed `query_text` and retrieve top-k most similar documents.

        Args:
            query_text:   User query string.
            top_k:        Number of results to return.
            where_filter: ChromaDB metadata filter dict.
                          Example: {"type": {"$in": ["law", "real_case"]}}

        Returns:
            List of dicts with keys: id, content, metadata, distance
        """
        query_embedding = self.encoder.encode([query_text]).tolist()

        kwargs: Dict[str, Any] = {
            "query_embeddings": query_embedding,
            "n_results": min(top_k, self.collection.count() or 1),
            "include": ["documents", "metadatas", "distances"],
        }
        if where_filter:
            kwargs["where"] = where_filter

        results = self.collection.query(**kwargs)

        parsed = []
        for i in range(len(results["ids"][0])):
            parsed.append({
                "id": results["ids"][0][i],
                "content": results["documents"][0][i],
                "metadata": self._deserialise_metadata(results["metadatas"][0][i]),
                "distance": results["distances"][0][i],
            })

        return parsed

    def query_by_type(
        self,
        query_text: str,
        doc_type: str,
        top_k: int = TOP_K_RETRIEVAL,
    ) -> List[Dict[str, Any]]:
        """Convenience: filter by document type before similarity search."""
        return self.query(
            query_text=query_text,
            top_k=top_k,
            where_filter={"type": {"$eq": doc_type}},
        )

    # ─── Stats ────────────────────────────────────────────────────────────────

    def count(self) -> int:
        return self.collection.count()

    def get_stats(self) -> Dict[str, Any]:
        """Return collection-level statistics."""
        return {
            "collection": self.collection_name,
            "total_documents": self.collection.count(),
            "embedding_model": self.embedding_model_name,
            "persist_dir": self.persist_dir,
        }

    # ─── Metadata Helpers ─────────────────────────────────────────────────────

    @staticmethod
    def _serialise_metadata(meta: Dict[str, Any]) -> Dict[str, Any]:
        """
        ChromaDB requires flat metadata with str/int/float/bool values.
        Lists are JSON-encoded to strings.
        """
        import json
        clean = {}
        for k, v in meta.items():
            if isinstance(v, (list, dict)):
                clean[k] = json.dumps(v)
            elif isinstance(v, bool):
                clean[k] = v
            elif isinstance(v, (int, float, str)):
                clean[k] = v
            else:
                clean[k] = str(v)
        return clean

    @staticmethod
    def _deserialise_metadata(meta: Dict[str, Any]) -> Dict[str, Any]:
        """Decode JSON-encoded list fields back to Python types."""
        import json
        clean = {}
        for k, v in meta.items():
            if isinstance(v, str):
                try:
                    decoded = json.loads(v)
                    if isinstance(decoded, (list, dict)):
                        clean[k] = decoded
                        continue
                except (json.JSONDecodeError, ValueError):
                    pass
            clean[k] = v
        return clean
