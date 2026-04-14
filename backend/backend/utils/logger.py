"""
backend/utils/logger.py
Centralised logging setup for the entire backend.
"""

import logging
import sys
from backend.config import LOG_LEVEL, LOG_FORMAT


def setup_logging() -> None:
    """Configure root logger. Call once at application startup."""
    logging.basicConfig(
        level=getattr(logging, LOG_LEVEL.upper(), logging.INFO),
        format=LOG_FORMAT,
        handlers=[logging.StreamHandler(sys.stdout)],
    )
    # Suppress noisy third-party loggers
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("chromadb").setLevel(logging.WARNING)
    logging.getLogger("sentence_transformers").setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
