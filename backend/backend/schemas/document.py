"""
backend/schemas/document.py
Core data structure for all ingested documents. 
This is moved here to avoid circular dependencies between ingestion and storage.
"""

from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any

@dataclass
class Document:
    """
    Represents a single ingested document chunk with rich metadata.
    
    Metadata schema enforced across all document types:
      - type         : "law" | "real_case" | "scenario" | "intent"
      - is_real_case : bool (critical — prevents fake cases being cited as real)
      - section      : str  (law section number or case ID)
      - keywords     : List[str]
      - intent       : str  (mapped intent label)
      - severity     : str  ("low" | "medium" | "high" | "critical")
      - source_file  : str  (originating file path)
    """
    page_content: str
    metadata: Dict[str, Any] = field(default_factory=dict)
    doc_id: Optional[str] = None

    def validate_metadata(self) -> bool:
        """Ensure required metadata fields are present."""
        required = {"type", "is_real_case"}
        return required.issubset(self.metadata.keys())

    def to_dict(self) -> Dict[str, Any]:
        return {
            "doc_id": self.doc_id,
            "page_content": self.page_content,
            "metadata": self.metadata,
        }
