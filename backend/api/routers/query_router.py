"""
api/routers/query_router.py

Query endpoints:
  POST /query         — main RAG query
  POST /query/stream  — streaming variant (SSE)
  GET  /history       — session query history
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, Request, HTTPException, status
from fastapi.responses import StreamingResponse

from backend.rag_service import RAGService
from api.schemas.query_schemas import QueryRequest, QueryResponse, ErrorResponse
from api.services.query_service import get_rag_service, process_query
from api.middleware.auth_middleware import get_current_user, get_session_id

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/query", tags=["Query"])


@router.post(
    "",
    response_model=QueryResponse,
    responses={
        200: {"description": "Successful legal query response."},
        422: {"model": ErrorResponse, "description": "Validation error."},
        503: {"model": ErrorResponse, "description": "Backend unavailable."},
    },
    summary="Submit a legal query",
    description=(
        "Submit a natural language cyber law query. "
        "Returns a structured legal analysis with applicable laws, "
        "real cases (where available), and actionable next steps."
    ),
)
async def query_endpoint(
    body: QueryRequest,
    request: Request,
    rag: RAGService = Depends(get_rag_service),
    user_id: str = Depends(get_current_user),
    session_id: Optional[str] = Depends(get_session_id),
) -> QueryResponse:
    """
    Main query endpoint.

    Flow:
      1. Pydantic validates body (QueryRequest)
      2. Auth middleware populates user_id / session_id
      3. process_query() calls backend RAGService
      4. Returns structured QueryResponse
    """
    # Prefer session_id from body if provided; fall back to header-derived one
    effective_session = body.session_id or session_id

    logger.info(
        f"Query received | user={user_id} | "
        f"session={effective_session} | "
        f"query_len={len(body.query)}"
    )

    return await process_query(
        request=body,
        rag=rag,
        user_id=user_id,
        session_id=effective_session,
    )


@router.post(
    "/stream",
    summary="Submit a streaming legal query (SSE)",
    description=(
        "Same as POST /query but streams the LLM response as "
        "Server-Sent Events (text/event-stream). "
        "Useful for real-time display in mobile and web clients."
    ),
)
async def stream_query_endpoint(
    body: QueryRequest,
    request: Request,
    rag: RAGService = Depends(get_rag_service),
    user_id: str = Depends(get_current_user),
    session_id: Optional[str] = Depends(get_session_id),
):
    """
    Streaming query endpoint using Server-Sent Events.
    Each chunk is emitted as `data: <text>\n\n`.
    """
    effective_session = body.session_id or session_id

    async def event_generator():
        try:
            async for chunk in rag.stream_query(
                query_text=body.query,
                session_id=effective_session,
                user_id=user_id,
            ):
                # SSE format
                yield f"data: {chunk}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            logger.error(f"Streaming error: {e}")
            yield f"data: [ERROR] {str(e)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # Disable Nginx buffering
        },
    )


@router.get(
    "/history",
    summary="Get query history for a session",
)
async def query_history(
    session_id: str,
    limit: int = 20,
    offset: int = 0,
    rag: RAGService = Depends(get_rag_service),
    user_id: str = Depends(get_current_user),
):
    """
    Retrieve paginated query history for a given session ID.
    Useful for conversation context in client apps.
    """
    history = rag.sqlite.get_query_history(
        session_id=session_id,
        limit=limit,
        offset=offset,
    )
    return {
        "success": True,
        "session_id": session_id,
        "count": len(history),
        "history": history,
    }
