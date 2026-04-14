"""
api/schemas/query_schemas.py

Pydantic v2 schemas for request/response validation.
Using strict typing so API contracts are explicit and versioned.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator
from api.config import MAX_QUERY_LENGTH


# ─── Request Schemas ──────────────────────────────────────────────────────────

class QueryRequest(BaseModel):
    """POST /query request body."""

    query: str = Field(
        ...,
        min_length=3,
        max_length=MAX_QUERY_LENGTH,
        description="The user's legal question or scenario.",
        examples=["What are the penalties for cyberstalking in India?"],
    )
    session_id: Optional[str] = Field(
        default=None,
        description="Optional session ID for grouping conversation history.",
    )
    top_k: Optional[int] = Field(
        default=5,
        ge=1,
        le=15,
        description="Number of source documents to include in context.",
    )

    @field_validator("query")
    @classmethod
    def query_must_not_be_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Query must not be blank.")
        return v.strip()


# ─── Response Schemas ─────────────────────────────────────────────────────────

class IntentInfo(BaseModel):
    """Detected query intent metadata."""
    label: str
    confidence: float


class SourceDocument(BaseModel):
    """Metadata for a single retrieved source document."""
    id: str
    type: str                       # law | real_case | scenario
    is_real_case: bool
    section: str
    severity: str
    rerank_score: float
    rank: int


class QueryMeta(BaseModel):
    """Processing metadata attached to every response."""
    query_log_id: str
    duration_ms: int
    model: str


class QueryResponse(BaseModel):
    """POST /query response body."""
    success: bool = True
    answer: str
    intent: IntentInfo
    sources: List[SourceDocument]
    meta: QueryMeta

    @classmethod
    def from_rag_response(cls, rag_response) -> "QueryResponse":
        """Build QueryResponse from a backend RAGResponse object."""
        return cls(
            answer=rag_response.answer,
            intent=IntentInfo(
                label=rag_response.intent_label,
                confidence=rag_response.intent_confidence,
            ),
            sources=[SourceDocument(**s) for s in rag_response.sources],
            meta=QueryMeta(
                query_log_id=rag_response.query_log_id,
                duration_ms=rag_response.duration_ms,
                model=rag_response.model,
            ),
        )


# ─── Health Check Schema ──────────────────────────────────────────────────────

class ComponentHealth(BaseModel):
    status: str
    extra: Optional[Dict[str, Any]] = None


class HealthResponse(BaseModel):
    """GET /health response body."""
    status: str
    version: str
    components: Dict[str, Any]


# ─── Error Schema ─────────────────────────────────────────────────────────────

class ErrorResponse(BaseModel):
    """Standardised error response envelope."""
    success: bool = False
    error: str
    detail: Optional[str] = None
    code: Optional[str] = None
