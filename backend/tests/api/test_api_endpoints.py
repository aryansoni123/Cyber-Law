"""
tests/api/test_api_endpoints.py

API endpoint tests using FastAPI's TestClient.
Backend services are mocked so these tests are fast and isolated.

Run with: pytest tests/api/ -v
"""

import pytest
from unittest.mock import MagicMock, AsyncMock, patch
from fastapi.testclient import TestClient


# ─── App Fixture ──────────────────────────────────────────────────────────────

@pytest.fixture(scope="module")
def mock_rag_service():
    """
    A fully mocked RAGService for use in API tests.
    Avoids loading ML models during testing.
    """
    from backend.rag_service import RAGResponse

    service = MagicMock()
    service.get_health.return_value = {
        "status": "ok",
        "components": {
            "chromadb": {"status": "ok", "document_count": 250},
            "sqlite": {"status": "ok", "total_queries": 42},
            "intent_matcher": {"status": "ok", "intent_count": 10},
            "llm": {"status": "ok", "model": "gemini-1.5-pro"},
        },
    }
    service.chroma.count.return_value = 250
    service.chroma.get_stats.return_value = {
        "collection": "cyberlaw_docs",
        "total_documents": 250,
    }
    service.sqlite.get_stats.return_value = {
        "total_queries": 42,
        "total_ingestions": 3,
        "avg_query_duration_ms": 1200.0,
    }
    service.sqlite.get_query_history.return_value = [
        {
            "id": "abc123",
            "query": "What is Section 66C?",
            "intent_label": "identity_theft",
            "llm_response": "Section 66C deals with identity theft.",
            "duration_ms": 800,
            "session_id": "sess_001",
            "created_at": 1700000000.0,
        }
    ]

    # Async query mock
    mock_response = RAGResponse(
        answer=(
            "**1. Identified Issue**\nIdentity theft under IT Act.\n\n"
            "**2. Applicable Laws**\nSection 66C, IT Act 2000.\n\n"
            "**3. Explanation**\nThe accused used stolen credentials.\n\n"
            "**4. Punishment**\nUp to 3 years imprisonment.\n\n"
            "**5. What You Should Do Next**\nFile a complaint with cybercell."
        ),
        intent_label="identity_theft",
        intent_confidence=0.87,
        sources=[
            {
                "id": "law_66C_abc",
                "type": "law",
                "is_real_case": False,
                "section": "66C",
                "severity": "high",
                "rerank_score": 0.95,
                "rank": 1,
            }
        ],
        query_log_id="log_abc123",
        duration_ms=1450,
        model="gemini-1.5-pro",
    )
    service.query = AsyncMock(return_value=mock_response)

    return service


@pytest.fixture(scope="module")
def client(mock_rag_service):
    """TestClient with RAGService dependency overridden."""
    from api.main import create_app
    from api.services.query_service import get_rag_service

    app = create_app()
    app.dependency_overrides[get_rag_service] = lambda: mock_rag_service

    with TestClient(app) as c:
        yield c


# ─── Health Endpoint Tests ────────────────────────────────────────────────────

class TestHealthEndpoints:

    def test_ping_returns_200(self, client):
        response = client.get("/health/ping")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"

    def test_health_check_returns_components(self, client):
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert "chromadb" in data["components"]
        assert "llm" in data["components"]

    def test_stats_endpoint(self, client):
        response = client.get("/health/stats")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "stats" in data
        assert "chromadb" in data


# ─── Query Endpoint Tests ─────────────────────────────────────────────────────

class TestQueryEndpoint:

    def test_successful_query(self, client):
        response = client.post(
            "/api/v1/query",
            json={"query": "What are the penalties for identity theft in India?"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "answer" in data
        assert "intent" in data
        assert "sources" in data
        assert "meta" in data

    def test_query_response_structure(self, client):
        response = client.post(
            "/api/v1/query",
            json={"query": "Someone hacked my bank account."},
        )
        data = response.json()
        # Intent
        assert "label" in data["intent"]
        assert "confidence" in data["intent"]
        # Sources
        for source in data["sources"]:
            assert "id" in source
            assert "type" in source
            assert "is_real_case" in source
            assert "rank" in source
        # Meta
        assert "query_log_id" in data["meta"]
        assert "duration_ms" in data["meta"]

    def test_query_with_session_id(self, client):
        response = client.post(
            "/api/v1/query",
            json={
                "query": "What is cyberstalking?",
                "session_id": "test_session_123",
            },
        )
        assert response.status_code == 200

    def test_query_with_custom_top_k(self, client):
        response = client.post(
            "/api/v1/query",
            json={"query": "Explain Section 66A.", "top_k": 3},
        )
        assert response.status_code == 200


# ─── Input Validation Tests ───────────────────────────────────────────────────

class TestInputValidation:

    def test_empty_query_rejected(self, client):
        response = client.post("/api/v1/query", json={"query": ""})
        assert response.status_code == 422

    def test_whitespace_only_query_rejected(self, client):
        response = client.post("/api/v1/query", json={"query": "   "})
        assert response.status_code == 422

    def test_query_too_short_rejected(self, client):
        response = client.post("/api/v1/query", json={"query": "ab"})
        assert response.status_code == 422

    def test_top_k_out_of_range_rejected(self, client):
        response = client.post(
            "/api/v1/query",
            json={"query": "Valid query text.", "top_k": 100},
        )
        assert response.status_code == 422

    def test_missing_query_field_rejected(self, client):
        response = client.post("/api/v1/query", json={})
        assert response.status_code == 422

    def test_valid_query_passes_validation(self, client):
        response = client.post(
            "/api/v1/query",
            json={"query": "What is the IT Act 2000?"},
        )
        assert response.status_code == 200


# ─── Auth Tests ───────────────────────────────────────────────────────────────

class TestAuthMiddleware:

    def test_health_ping_bypasses_auth(self, client):
        """Public endpoints must always return 200 regardless of auth state."""
        response = client.get("/health/ping")
        assert response.status_code == 200

    def test_query_accessible_when_auth_disabled(self, client):
        """With AUTH_ENABLED=false, queries must pass without a token."""
        response = client.post(
            "/api/v1/query",
            json={"query": "What is cybercrime?"},
        )
        # AUTH_ENABLED defaults to false in test config
        assert response.status_code == 200


# ─── History Endpoint Tests ───────────────────────────────────────────────────

class TestHistoryEndpoint:

    def test_get_history_returns_list(self, client):
        response = client.get("/api/v1/query/history?session_id=sess_001")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "history" in data
        assert isinstance(data["history"], list)

    def test_history_requires_session_id(self, client):
        response = client.get("/api/v1/query/history")
        assert response.status_code == 422
