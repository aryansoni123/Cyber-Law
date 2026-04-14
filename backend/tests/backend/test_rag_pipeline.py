"""
tests/backend/test_rag_pipeline.py

Unit + integration tests for core backend components.
Run with: pytest tests/backend/ -v
"""

import json
import pytest
import tempfile
from pathlib import Path
from unittest.mock import MagicMock, patch, AsyncMock

# ─── Fixtures ─────────────────────────────────────────────────────────────────

@pytest.fixture
def sample_law_records():
    return [
        {
            "section": "66A",
            "title": "Punishment for sending offensive messages",
            "description": (
                "Any person who sends by means of a computer resource "
                "any information that is grossly offensive shall be punished."
            ),
            "punishment": "Imprisonment up to 3 years and fine.",
            "keywords": ["offensive", "message", "computer"],
            "intent": "cyberbullying",
            "severity": "medium",
        },
        {
            "section": "66C",
            "title": "Identity Theft",
            "description": "Whoever fraudulently or dishonestly makes use of the electronic signature, password or any other unique identification feature of any other person.",
            "punishment": "Imprisonment up to 3 years and fine up to Rs. 1 lakh.",
            "keywords": ["identity", "theft", "password", "fraud"],
            "intent": "identity_theft",
            "severity": "high",
        },
    ]


@pytest.fixture
def sample_case_records():
    return [
        {
            "case_id": "CASE_001",
            "title": "State v. Accused in Phishing Scheme",
            "facts": "Accused created fake banking website to steal credentials.",
            "judgment": "Convicted under Section 66D IT Act.",
            "is_real_case": True,
            "applicable_sections": ["66D"],
            "keywords": ["phishing", "banking", "fraud"],
            "intent": "financial_fraud",
            "severity": "high",
        },
        {
            "case_id": "CASE_002",
            "title": "Online Harassment Scenario",
            "facts": "Victim received threatening messages via social media.",
            "judgment": "Illustrative — not a real case.",
            "is_real_case": False,
            "applicable_sections": ["66A", "67"],
            "keywords": ["harassment", "threat", "social_media"],
            "intent": "cyberbullying",
            "severity": "medium",
        },
    ]


@pytest.fixture
def sample_intent_records():
    return [
        {
            "intent_label": "identity_theft",
            "description": "User is asking about stolen identity or fraudulent use of credentials.",
            "example_queries": [
                "someone stole my password",
                "my account was hacked",
                "identity fraud online",
            ],
            "keywords": ["identity", "password", "account", "fraud"],
        },
        {
            "intent_label": "cyberbullying",
            "description": "User is asking about online harassment or threatening messages.",
            "example_queries": [
                "I am being harassed online",
                "someone is threatening me on WhatsApp",
            ],
            "keywords": ["harassment", "threat", "bully", "message"],
        },
    ]


@pytest.fixture
def law_json_file(sample_law_records, tmp_path):
    path = tmp_path / "legal_sections.json"
    path.write_text(json.dumps(sample_law_records), encoding="utf-8")
    return path


@pytest.fixture
def case_json_file(sample_case_records, tmp_path):
    path = tmp_path / "legal_cases.json"
    path.write_text(json.dumps(sample_case_records), encoding="utf-8")
    return path


@pytest.fixture
def intent_json_file(sample_intent_records, tmp_path):
    path = tmp_path / "query_intents.json"
    path.write_text(json.dumps(sample_intent_records), encoding="utf-8")
    return path


# ─── JSONLoader Tests ─────────────────────────────────────────────────────────

class TestJSONLoader:

    def test_load_law_records(self, law_json_file):
        from backend.ingestion.json_loader import JSONLoader
        loader = JSONLoader(law_json_file, dataset_type="law")
        docs = loader.load()

        assert len(docs) == 2
        for doc in docs:
            assert doc.metadata["type"] == "law"
            assert doc.metadata["is_real_case"] is False
            assert "section" in doc.metadata
            assert doc.page_content.strip() != ""

    def test_law_doc_content_includes_section_and_punishment(self, law_json_file):
        from backend.ingestion.json_loader import JSONLoader
        loader = JSONLoader(law_json_file, dataset_type="law")
        docs = loader.load()
        first = docs[0]
        assert "66A" in first.page_content or "Section" in first.page_content
        assert "Punishment" in first.page_content

    def test_load_case_records_real_vs_scenario(self, case_json_file):
        from backend.ingestion.json_loader import JSONLoader
        loader = JSONLoader(case_json_file, dataset_type="case")
        docs = loader.load()

        types = {d.metadata["type"] for d in docs}
        assert "real_case" in types
        assert "scenario" in types

        real_doc = next(d for d in docs if d.metadata["type"] == "real_case")
        scenario_doc = next(d for d in docs if d.metadata["type"] == "scenario")

        assert real_doc.metadata["is_real_case"] is True
        assert scenario_doc.metadata["is_real_case"] is False

    def test_load_intent_records(self, intent_json_file):
        from backend.ingestion.json_loader import JSONLoader
        loader = JSONLoader(intent_json_file, dataset_type="intent")
        docs = loader.load()

        assert len(docs) == 2
        for doc in docs:
            assert doc.metadata["type"] == "intent"
            assert doc.metadata["intent"] != ""

    def test_invalid_dataset_type_raises(self, law_json_file):
        from backend.ingestion.json_loader import JSONLoader
        with pytest.raises(ValueError, match="Invalid dataset_type"):
            JSONLoader(law_json_file, dataset_type="unknown")

    def test_missing_file_raises(self, tmp_path):
        from backend.ingestion.json_loader import JSONLoader
        with pytest.raises(FileNotFoundError):
            JSONLoader(tmp_path / "nonexistent.json", dataset_type="law")

    def test_metadata_validation_passes(self, law_json_file):
        from backend.ingestion.json_loader import JSONLoader
        loader = JSONLoader(law_json_file, dataset_type="law")
        docs = loader.load()
        for doc in docs:
            assert doc.validate_metadata() is True


# ─── IntentMatcher Tests ──────────────────────────────────────────────────────

class TestIntentMatcher:

    @pytest.fixture
    def intent_docs(self, intent_json_file):
        from backend.ingestion.json_loader import JSONLoader
        return JSONLoader(intent_json_file, dataset_type="intent").load()

    def test_match_known_intent(self, intent_docs):
        from backend.intent.intent_matcher import IntentMatcher
        matcher = IntentMatcher(intent_documents=intent_docs)

        result = matcher.match("someone stole my account password")
        assert result.intent_label == "identity_theft"
        assert result.confidence > 0.0

    def test_match_returns_fallback_for_empty_docs(self):
        from backend.intent.intent_matcher import IntentMatcher
        matcher = IntentMatcher(intent_documents=[])
        result = matcher.match("some query")
        assert result.intent_label == "general_legal_query"

    def test_match_low_confidence_returns_fallback(self, intent_docs):
        from backend.intent.intent_matcher import IntentMatcher
        matcher = IntentMatcher(intent_documents=intent_docs)
        matcher.CONFIDENCE_THRESHOLD = 0.99  # Artificially high
        result = matcher.match("completely unrelated text about cooking recipes")
        assert result.is_confident is False

    def test_get_all_intents(self, intent_docs):
        from backend.intent.intent_matcher import IntentMatcher
        matcher = IntentMatcher(intent_documents=intent_docs)
        intents = matcher.get_all_intents()
        assert "identity_theft" in intents
        assert "cyberbullying" in intents


# ─── SQLiteManager Tests ──────────────────────────────────────────────────────

class TestSQLiteManager:

    @pytest.fixture
    def db(self, tmp_path):
        from backend.db.sqlite_manager import SQLiteManager
        return SQLiteManager(db_path=tmp_path / "test.db")

    def test_log_query_returns_id(self, db):
        log_id = db.log_query(
            query="What is Section 66C?",
            llm_response="Section 66C deals with identity theft.",
            intent_label="identity_theft",
            duration_ms=450,
        )
        assert log_id is not None
        assert len(log_id) == 32  # UUID hex

    def test_get_query_history(self, db):
        db.log_query("query 1", "response 1", session_id="session_abc")
        db.log_query("query 2", "response 2", session_id="session_abc")
        db.log_query("query 3", "response 3", session_id="session_xyz")

        history = db.get_query_history(session_id="session_abc")
        assert len(history) == 2
        assert all(h["session_id"] == "session_abc" for h in history)

    def test_log_ingestion_and_retrieve(self, db):
        summary = {"legal_sections": 50, "ipc_sections": 100, "total": 150}
        db.log_ingestion(summary)
        history = db.get_ingestion_history(limit=1)
        assert len(history) == 1
        assert history[0]["summary"]["total"] == 150

    def test_upsert_and_get_intent_mapping(self, db):
        db.upsert_intent_mapping("cyberbullying", ["66A", "67"], priority=2)
        mapping = db.get_intent_mapping("cyberbullying")
        assert mapping is not None
        assert "66A" in mapping["section_hints"]
        assert mapping["priority"] == 2

    def test_get_stats_returns_counts(self, db):
        db.log_query("q1", "r1")
        db.log_query("q2", "r2")
        stats = db.get_stats()
        assert stats["total_queries"] == 2

    def test_upsert_intent_mapping_is_idempotent(self, db):
        db.upsert_intent_mapping("cyberbullying", ["66A"], priority=3)
        db.upsert_intent_mapping("cyberbullying", ["66A", "67"], priority=2)
        mapping = db.get_intent_mapping("cyberbullying")
        assert len(mapping["section_hints"]) == 2
        assert mapping["priority"] == 2


# ─── Document Model Tests ─────────────────────────────────────────────────────

class TestDocument:

    def test_validate_metadata_passes(self):
        from backend.ingestion.document_loader import Document
        doc = Document(
            page_content="Test content",
            metadata={"type": "law", "is_real_case": False},
            doc_id="test_001",
        )
        assert doc.validate_metadata() is True

    def test_validate_metadata_fails_missing_type(self):
        from backend.ingestion.document_loader import Document
        doc = Document(
            page_content="Test content",
            metadata={"is_real_case": False},
        )
        assert doc.validate_metadata() is False

    def test_to_dict_serialises_correctly(self):
        from backend.ingestion.document_loader import Document
        doc = Document(
            page_content="Content here",
            metadata={"type": "law", "is_real_case": False, "section": "66C"},
            doc_id="law_66C_abc123",
        )
        d = doc.to_dict()
        assert d["doc_id"] == "law_66C_abc123"
        assert d["page_content"] == "Content here"
        assert d["metadata"]["section"] == "66C"


# ─── ChromaStore Tests (mocked) ───────────────────────────────────────────────

class TestChromaStoreMocked:
    """
    ChromaStore tests using mocks to avoid loading actual ML models in CI.
    Use integration tests (test_integration.py) for full model tests.
    """

    @patch("backend.vectordb.chroma_store.SentenceTransformer")
    @patch("backend.vectordb.chroma_store.chromadb.PersistentClient")
    def test_upsert_calls_collection(self, mock_client, mock_encoder, tmp_path):
        from backend.ingestion.document_loader import Document
        from backend.vectordb.chroma_store import ChromaStore

        mock_encoder.return_value.encode.return_value = [[0.1] * 384]
        mock_collection = MagicMock()
        mock_client.return_value.get_or_create_collection.return_value = mock_collection

        store = ChromaStore(persist_dir=str(tmp_path))
        doc = Document(
            page_content="Test law content",
            metadata={"type": "law", "is_real_case": False},
            doc_id="test_001",
        )
        store.upsert_documents([doc])
        mock_collection.upsert.assert_called_once()

    @patch("backend.vectordb.chroma_store.SentenceTransformer")
    @patch("backend.vectordb.chroma_store.chromadb.PersistentClient")
    def test_query_returns_parsed_results(self, mock_client, mock_encoder, tmp_path):
        from backend.vectordb.chroma_store import ChromaStore

        mock_encoder.return_value.encode.return_value = [[0.1] * 384]
        mock_collection = MagicMock()
        mock_collection.count.return_value = 10
        mock_collection.query.return_value = {
            "ids": [["doc_1", "doc_2"]],
            "documents": [["Content A", "Content B"]],
            "metadatas": [[{"type": "law", "is_real_case": "false"}, {"type": "real_case", "is_real_case": "true"}]],
            "distances": [[0.1, 0.3]],
        }
        mock_client.return_value.get_or_create_collection.return_value = mock_collection

        store = ChromaStore(persist_dir=str(tmp_path))
        results = store.query("test query", top_k=2)

        assert len(results) == 2
        assert results[0]["id"] == "doc_1"
        assert results[0]["content"] == "Content A"
