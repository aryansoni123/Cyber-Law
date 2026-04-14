"""
api/main.py

FastAPI application factory.
This module creates and configures the FastAPI app instance.

Entry point:   uvicorn api.main:app --host 0.0.0.0 --port 8000
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from api.config import CORS_ORIGINS, AUTH_ENABLED, API_PORT
from api.routers import query_router, health_router
from api.middleware.auth_middleware import AuthMiddleware
from api.services.query_service import get_rag_service
from backend.utils.logger import setup_logging

setup_logging()
logger = logging.getLogger(__name__)


# ─── Lifespan ────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Startup: pre-initialise the RAGService so the first request is fast.
    Shutdown: clean up resources if needed.
    """
    logger.info("=" * 60)
    logger.info("  CyberLaw RAG Assistant — Starting Up")
    logger.info(f"  Auth enabled: {AUTH_ENABLED}")
    logger.info(f"  Port: {API_PORT}")
    logger.info("=" * 60)

    # Pre-warm the RAG service (loads models, connects to ChromaDB)
    try:
        get_rag_service()
        logger.info("RAGService pre-warmed successfully.")
    except Exception as e:
        logger.error(f"RAGService pre-warm failed (will retry on first request): {e}")

    yield

    # Shutdown
    logger.info("CyberLaw RAG Assistant — Shutting Down.")


# ─── App Factory ─────────────────────────────────────────────────────────────

def create_app() -> FastAPI:
    app = FastAPI(
        title="CyberLaw RAG Assistant API",
        description=(
            "Production-ready Retrieval-Augmented Generation API for Indian "
            "Cyber Law queries. Powered by ChromaDB + HuggingFace + Gemini."
        ),
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # ── CORS ─────────────────────────────────────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Session-Id"],
    )

    # ── Auth Middleware ───────────────────────────────────────────────────────
    # Must be added AFTER CORSMiddleware so CORS preflight (OPTIONS) passes through.
    app.add_middleware(AuthMiddleware)

    # ── Routers ───────────────────────────────────────────────────────────────
    app.include_router(health_router)
    app.include_router(query_router, prefix="/api/v1")

    # ── Global Exception Handlers ────────────────────────────────────────────
    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ):
        """Return clean 422 JSON for Pydantic validation failures."""
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "success": False,
                "error": "Validation error",
                "detail": exc.errors(),
            },
        )

    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        """Catch-all for unhandled exceptions — never expose stack traces."""
        logger.exception(f"Unhandled exception on {request.url.path}: {exc}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "error": "Internal server error",
                "detail": "An unexpected error occurred. Please try again.",
            },
        )

    return app


# ─── App Instance ─────────────────────────────────────────────────────────────
# Uvicorn imports this directly: `uvicorn api.main:app`
app = create_app()
