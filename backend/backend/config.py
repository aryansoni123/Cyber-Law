"""
backend/config.py
Central configuration for backend services.
All environment variables and constants are managed here.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
PROCESSED_DATA_DIR = DATA_DIR / "processed"
CHROMA_PERSIST_DIR = BASE_DIR / "chroma_db"
SQLITE_DB_PATH = BASE_DIR / "cyberlaw_logs.db"

# ─── Embedding Model ──────────────────────────────────────────────────────────
EMBEDDING_MODEL_NAME = os.getenv(
    "EMBEDDING_MODEL_NAME",
    "sentence-transformers/all-MiniLM-L6-v2"
)
EMBEDDING_DEVICE = os.getenv("EMBEDDING_DEVICE", "cpu")  # or "cuda"

# ─── Cross-Encoder Reranker ───────────────────────────────────────────────────
RERANKER_MODEL_NAME = os.getenv(
    "RERANKER_MODEL_NAME",
    "cross-encoder/ms-marco-MiniLM-L-6-v2"
)

# ─── ChromaDB ─────────────────────────────────────────────────────────────────
CHROMA_COLLECTION_NAME = os.getenv("CHROMA_COLLECTION_NAME", "cyberlaw_docs")
CHROMA_DISTANCE_METRIC = "cosine"

# ─── Retrieval ────────────────────────────────────────────────────────────────
TOP_K_RETRIEVAL = int(os.getenv("TOP_K_RETRIEVAL", "20"))
TOP_K_RERANK = int(os.getenv("TOP_K_RERANK", "5"))

# Type priority weights for reranking (lower = higher priority)
TYPE_PRIORITY = {
    "law": 1,
    "real_case": 2,
    "scenario": 3,
    "intent": 4,
}

# ─── LLM – Gemini via LangChain ───────────────────────────────────────────────
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0.2"))
LLM_MAX_OUTPUT_TOKENS = int(os.getenv("LLM_MAX_OUTPUT_TOKENS", "2048"))

# ─── OCR ──────────────────────────────────────────────────────────────────────
TESSERACT_CMD = os.getenv("TESSERACT_CMD", "/usr/bin/tesseract")
OCR_LANGUAGE = os.getenv("OCR_LANGUAGE", "eng")

# ─── Data File Paths ──────────────────────────────────────────────────────────
LEGAL_SECTIONS_PATH = RAW_DATA_DIR / "legal_sections.json"
IPC_SECTIONS_PATH = RAW_DATA_DIR / "ipc_sections.json"
LEGAL_CASES_PATH = RAW_DATA_DIR / "legal_cases.json"
QUERY_INTENTS_PATH = RAW_DATA_DIR / "query_intents.json"

# ─── Logging ──────────────────────────────────────────────────────────────────
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
LOG_FORMAT = "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
