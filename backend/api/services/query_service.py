"""
api/services/query_service.py

API service layer — thin adapter between FastAPI routers and the backend RAGService.

Responsibilities:
  - Hold the RAGService singleton (initialised once at startup)
  - Translate API-layer request objects into backend calls
  - Handle API-level exceptions and wrap them in clean HTTP errors
  - Keep routers completely free of business logic

The RAGService is initialised lazily (on first use) to avoid blocking
the application startup if backends are slow (e.g. loading large models).
"""

import logging
from functools import lru_cache
from typing import Optional

from fastapi import HTTPException, status

from backend.rag_service import RAGService, RAGResponse
from api.schemas.query_schemas import QueryRequest, QueryResponse, HealthResponse

logger = logging.getLogger(__name__)

# Module-level singleton — initialised once, shared across all requests
_rag_service: Optional[RAGService] = None


def get_rag_service() -> RAGService:
    """
    FastAPI dependency that returns the shared RAGService instance.
    Initialises lazily on first call.

    Usage in routers:
        @router.post("/query")
        async def query(rag: RAGService = Depends(get_rag_service)):
            ...
    """
    global _rag_service
    if _rag_service is None:
        logger.info("Initialising RAGService singleton...")
        try:
            _rag_service = RAGService()
        except Exception as e:
            logger.critical(f"Failed to initialise RAGService: {e}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Backend service unavailable: {str(e)}",
            )
    return _rag_service


async def process_query(
    request: QueryRequest,
    rag: RAGService,
    user_id: str = "anonymous",
    session_id: Optional[str] = None,
) -> QueryResponse:
    """
    Execute the full RAG query pipeline and return a QueryResponse.

    Wraps backend exceptions in HTTP-appropriate errors so routers
    stay clean and consistent.

    Args:
        request:    Validated QueryRequest from the router.
        rag:        RAGService instance (injected via dependency).
        user_id:    Authenticated user ID (from auth middleware).
        session_id: Optional session identifier.

    Returns:
        QueryResponse ready for JSON serialisation.

    Raises:
        HTTPException 422 — invalid query (caught before this point by Pydantic)
        HTTPException 503 — backend/LLM failure
        HTTPException 500 — unexpected internal error
    """
    try:
        rag_response: RAGResponse = await rag.query(
            query_text=request.query,
            session_id=session_id,
            user_id=user_id,
            top_k=request.top_k or 5,
        )
        return QueryResponse.from_rag_response(rag_response)

    except RuntimeError as e:
        # LLM call failed (Gemini API error, network issue, etc.)
        logger.error(f"LLM runtime error: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Language model service error: {str(e)}",
        )
    except Exception as e:
        logger.exception(f"Unexpected error during query processing: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal error occurred. Please try again.",
        )


def get_health_status(rag: RAGService) -> HealthResponse:
    """
    Collect component health from RAGService and build HealthResponse.
    """
    try:
        health = rag.get_health()
        return HealthResponse(
            status=health["status"],
            version="1.0.0",
            components=health["components"],
        )
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return HealthResponse(
            status="degraded",
            version="1.0.0",
            components={"error": str(e)},
        )
