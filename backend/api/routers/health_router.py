"""
api/routers/health_router.py

Health and diagnostic endpoints:
  GET /health          — full component health
  GET /health/ping     — lightweight liveness probe
  GET /health/stats    — usage statistics
"""

import logging

from fastapi import APIRouter, Depends

from backend.rag_service import RAGService
from api.schemas.query_schemas import HealthResponse
from api.services.query_service import get_rag_service, get_health_status

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Full health check",
    description="Returns the health status of all backend components.",
)
async def health_check(
    rag: RAGService = Depends(get_rag_service),
) -> HealthResponse:
    """
    Detailed health check.
    Reports status of ChromaDB, SQLite, IntentMatcher, and LLM.
    """
    return get_health_status(rag)


@router.get(
    "/health/ping",
    summary="Lightweight liveness probe",
    description="Returns 200 OK if the API process is alive. No backend calls.",
)
async def ping():
    """Used by load balancers and container orchestrators for liveness probing."""
    return {"status": "ok", "message": "pong"}


@router.get(
    "/health/stats",
    summary="Usage statistics",
    description="Returns aggregate query and ingestion statistics from SQLite.",
)
async def stats(
    rag: RAGService = Depends(get_rag_service),
):
    """Aggregate usage stats from the SQLite log database."""
    return {
        "success": True,
        "stats": rag.sqlite.get_stats(),
        "chromadb": rag.chroma.get_stats(),
    }
