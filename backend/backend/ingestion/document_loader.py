"""
backend/ingestion/document_loader.py
Abstract base class for all document loaders.
"""

from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any
from pathlib import Path


from backend.schemas.document import Document


class DocumentLoader(ABC):
    """
    Abstract base class for all document loaders.
    Subclasses must implement `load()`.
    """

    def __init__(self, source_path: Path):
        self.source_path = Path(source_path)
        if not self.source_path.exists():
            raise FileNotFoundError(f"Source not found: {self.source_path}")

    @abstractmethod
    def load(self) -> List[Document]:
        """Load documents from source and return a list of Document objects."""
        ...

    def _build_metadata(
        self,
        doc_type: str,
        is_real_case: bool = False,
        section: str = "",
        keywords: Optional[List[str]] = None,
        intent: str = "",
        severity: str = "medium",
        extra: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Helper to build a standardised metadata dictionary."""
        meta = {
            "type": doc_type,
            "is_real_case": is_real_case,
            "section": section,
            "keywords": keywords or [],
            "intent": intent,
            "severity": severity,
            "source_file": str(self.source_path),
        }
        if extra:
            meta.update(extra)
        return meta
