"""
backend/ingestion/json_loader.py

Handles all JSON dataset ingestion with dataset-aware parsing:
  - legal_sections.json  → type: law
  - ipc_sections.json    → type: law
  - legal_cases.json     → type: real_case or scenario
  - query_intents.json   → type: intent (used only for intent detection)
"""

import json
import uuid
import logging
from pathlib import Path
from typing import List, Optional, Dict, Any

from backend.schemas.document import Document
from .document_loader import DocumentLoader

logger = logging.getLogger(__name__)


class JSONLoader(DocumentLoader):
    """
    Loads and parses structured JSON datasets into Document objects.

    The `dataset_type` parameter controls which parsing strategy is used:
      "law"         → legal_sections.json / ipc_sections.json
      "case"        → legal_cases.json
      "intent"      → query_intents.json
    """

    VALID_DATASET_TYPES = {"law", "case", "intent"}

    def __init__(self, source_path: Path, dataset_type: str):
        super().__init__(source_path)
        if dataset_type not in self.VALID_DATASET_TYPES:
            raise ValueError(
                f"Invalid dataset_type '{dataset_type}'. "
                f"Must be one of: {self.VALID_DATASET_TYPES}"
            )
        self.dataset_type = dataset_type

    def load(self) -> List[Document]:
        logger.info(f"Loading JSON [{self.dataset_type}]: {self.source_path.name}")
        with open(self.source_path, "r", encoding="utf-8") as f:
            raw_data = json.load(f)

        if not isinstance(raw_data, list):
            # Support both list-of-records and {"data": [...]} formats
            raw_data = raw_data.get("data", [raw_data])

        dispatch = {
            "law": self._parse_law_record,
            "case": self._parse_case_record,
            "intent": self._parse_intent_record,
        }
        parser = dispatch[self.dataset_type]

        documents: List[Document] = []
        for idx, record in enumerate(raw_data):
            try:
                doc = parser(record, idx)
                if doc:
                    documents.append(doc)
            except Exception as e:
                logger.warning(f"Skipping record {idx} due to error: {e}")

        logger.info(f"Loaded {len(documents)} documents from {self.source_path.name}")
        return documents

    # ─── Per-dataset Parsers ──────────────────────────────────────────────────

    def _parse_law_record(self, record: Dict[str, Any], idx: int) -> Optional[Document]:
        """
        Expected fields (flexible — falls back gracefully):
          section, title, description, punishment, keywords, intent, severity
        """
        section = record.get("section", record.get("section_number", str(idx)))
        title = record.get("title", record.get("name", ""))
        description = record.get("description", record.get("content", ""))
        punishment = record.get("punishment", record.get("penalty", ""))

        if not description:
            return None

        # Build a rich text block for embedding
        content_parts = []
        if title:
            content_parts.append(f"Section {section}: {title}")
        content_parts.append(description)
        if punishment:
            content_parts.append(f"Punishment: {punishment}")

        page_content = "\n".join(content_parts).strip()

        metadata = self._build_metadata(
            doc_type="law",
            is_real_case=False,
            section=str(section),
            keywords=record.get("keywords", []),
            intent=record.get("intent", ""),
            severity=record.get("severity", "medium"),
            extra={
                "title": title,
                "punishment": punishment,
                "source_dataset": self.source_path.stem,
            },
        )

        return Document(
            page_content=page_content,
            metadata=metadata,
            doc_id=f"law_{self.source_path.stem}_{section}_{uuid.uuid4().hex[:8]}",
        )

    def _parse_case_record(self, record: Dict[str, Any], idx: int) -> Optional[Document]:
        """
        Expected fields:
          case_id, title, facts, judgment, applicable_sections,
          is_real_case (bool), keywords, intent, severity
        """
        case_id = record.get("case_id", record.get("id", str(idx)))
        title = record.get("title", record.get("name", f"Case {idx}"))
        facts = record.get("facts", record.get("description", ""))
        judgment = record.get("judgment", record.get("verdict", ""))

        if not facts:
            return None

        is_real = bool(record.get("is_real_case", False))
        doc_type = "real_case" if is_real else "scenario"

        content_parts = [f"Case: {title}", f"Facts: {facts}"]
        if judgment:
            content_parts.append(f"Judgment: {judgment}")

        applicable = record.get("applicable_sections", [])
        if applicable:
            content_parts.append(f"Applicable Sections: {', '.join(str(s) for s in applicable)}")

        page_content = "\n".join(content_parts).strip()

        metadata = self._build_metadata(
            doc_type=doc_type,
            is_real_case=is_real,
            section=str(record.get("primary_section", "")),
            keywords=record.get("keywords", []),
            intent=record.get("intent", ""),
            severity=record.get("severity", "medium"),
            extra={
                "case_id": case_id,
                "title": title,
                "applicable_sections": applicable,
                "source_dataset": self.source_path.stem,
            },
        )

        return Document(
            page_content=page_content,
            metadata=metadata,
            doc_id=f"case_{case_id}_{uuid.uuid4().hex[:8]}",
        )

    def _parse_intent_record(self, record: Dict[str, Any], idx: int) -> Optional[Document]:
        """
        Expected fields: intent_label, description, example_queries, keywords
        These are loaded separately and used ONLY for intent matching — NOT
        stored in the main vector collection.
        """
        intent_label = record.get("intent_label", record.get("intent", str(idx)))
        description = record.get("description", "")
        example_queries = record.get("example_queries", [])

        if not intent_label:
            return None

        content_parts = [f"Intent: {intent_label}"]
        if description:
            content_parts.append(description)
        if example_queries:
            content_parts.append("Examples: " + " | ".join(example_queries))

        page_content = "\n".join(content_parts).strip()

        metadata = self._build_metadata(
            doc_type="intent",
            is_real_case=False,
            section="",
            keywords=record.get("keywords", []),
            intent=intent_label,
            severity="low",
            extra={"example_queries": example_queries},
        )

        return Document(
            page_content=page_content,
            metadata=metadata,
            doc_id=f"intent_{intent_label}_{uuid.uuid4().hex[:8]}",
        )
