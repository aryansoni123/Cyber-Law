# ⚖️ CyberLaw RAG Assistant

A production-ready Retrieval-Augmented Generation (RAG) system for Indian Cyber Law queries, built with ChromaDB, HuggingFace embeddings, cross-encoder reranking, and Gemini via LangChain. Served via a clean FastAPI layer designed for mobile and web clients.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                │
│           Mobile App (Flutter/React Native) · Web (React)           │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ HTTP / SSE
┌──────────────────────────────▼──────────────────────────────────────┐
│                          API LAYER  (api/)                          │
│                                                                     │
│  FastAPI  ·  CORS  ·  Auth Middleware (placeholder → Firebase)      │
│                                                                     │
│  Routers:   POST /api/v1/query                                      │
│             POST /api/v1/query/stream  (SSE)                        │
│             GET  /health  /health/ping  /health/stats               │
│                                                                     │
│  Services:  query_service.py   ← thin adapter, no business logic    │
│  Schemas:   Pydantic v2 request / response models                   │
└──────────────────────────────┬──────────────────────────────────────┘
                               │  calls RAGService only
┌──────────────────────────────▼──────────────────────────────────────┐
│                       BACKEND LAYER  (backend/)                     │
│                                                                     │
│  rag_service.py  ←  single entry point for all API calls            │
│        │                                                            │
│        ├─► intent/         IntentMatcher (cosine similarity)        │
│        │       └── query_intents.json  (NOT in vector DB)           │
│        │                                                            │
│        ├─► retrieval/      RetrievalPipeline                        │
│        │       ├── Step 1: ChromaDB vector similarity search        │
│        │       └── Step 2: CrossEncoder reranking                   │
│        │                                                            │
│        ├─► vectordb/       ChromaStore (ChromaDB + HF embeddings)   │
│        │       └── Collections: law · real_case · scenario          │
│        │                                                            │
│        ├─► llm/            GeminiClient (LangChain)                 │
│        │       └── Strict system prompt + context injection         │
│        │                                                            │
│        ├─► db/             SQLiteManager                            │
│        │       └── query_logs · ingestion_logs · intent_mappings    │
│        │                                                            │
│        └─► ingestion/      IngestPipeline                           │
│                ├── JSONLoader  (law · case · intent datasets)       │
│                └── PDFLoader   (PyMuPDF → pdfplumber → Tesseract)   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
cyberlaw_rag/
│
├── backend/                        ← Core RAG logic (no HTTP concerns)
│   ├── config.py                   ← All env vars and constants
│   ├── rag_service.py              ← Top-level orchestrator (API entry point)
│   ├── ingestion/
│   │   ├── document_loader.py      ← Abstract base + Document dataclass
│   │   ├── json_loader.py          ← Parses law/case/intent JSON datasets
│   │   ├── pdf_loader.py           ← PyMuPDF + pdfplumber + Tesseract OCR
│   │   └── ingest_pipeline.py      ← Orchestrates full ingestion
│   ├── vectordb/
│   │   └── chroma_store.py         ← ChromaDB wrapper + HF embedding model
│   ├── intent/
│   │   └── intent_matcher.py       ← Semantic intent classification
│   ├── retrieval/
│   │   └── retrieval_pipeline.py   ← Hybrid retrieval + cross-encoder reranking
│   ├── llm/
│   │   ├── gemini_client.py        ← LangChain Gemini client (sync + async + stream)
│   │   └── system_prompt.py        ← Strict RAG system prompt builder
│   ├── db/
│   │   └── sqlite_manager.py       ← Query logs, ingestion logs, intent mappings
│   └── utils/
│       └── logger.py               ← Centralised logging setup
│
├── api/                            ← FastAPI layer (no RAG logic)
│   ├── main.py                     ← App factory, middleware, lifespan
│   ├── config.py                   ← API-specific config (CORS, auth, ports)
│   ├── routers/
│   │   ├── query_router.py         ← POST /query, POST /query/stream, GET /history
│   │   └── health_router.py        ← GET /health, /health/ping, /health/stats
│   ├── middleware/
│   │   └── auth_middleware.py      ← Placeholder auth → Firebase-ready
│   ├── services/
│   │   └── query_service.py        ← Adapter: API request → backend call
│   └── schemas/
│       └── query_schemas.py        ← Pydantic v2 request/response models
│
├── data/
│   ├── raw/                        ← Source datasets (JSON, PDFs)
│   │   ├── legal_sections.json     ← IT Act sections (type: law)
│   │   ├── ipc_sections.json       ← IPC sections (type: law)
│   │   ├── legal_cases.json        ← Real cases + scenarios
│   │   └── query_intents.json      ← Intent detection dataset
│   └── processed/                  ← Auto-generated processed files
│
├── tests/
│   ├── backend/
│   │   └── test_rag_pipeline.py    ← Unit tests: loaders, intent, SQLite, ChromaDB
│   └── api/
│       └── test_api_endpoints.py   ← API tests with mocked backend
│
├── scripts/
│   └── ingest.py                   ← CLI ingestion tool
│
├── chroma_db/                      ← ChromaDB persistent store (auto-created)
├── cyberlaw_logs.db                ← SQLite database (auto-created)
├── requirements.txt
├── .env.example
├── .gitignore
└── pytest.ini
```

---

## Quick Start

### 1. Prerequisites

```bash
# Python 3.10+
python --version

# Tesseract OCR (for scanned PDFs)
# Ubuntu/Debian:
sudo apt-get install tesseract-ocr

# macOS:
brew install tesseract

# Windows: Download installer from https://github.com/UB-Mannheim/tesseract/wiki
```

### 2. Clone and Set Up Environment

```bash
git clone https://github.com/yourorg/cyberlaw-rag.git
cd cyberlaw_rag

# Create virtual environment
python -m venv venv
source venv/bin/activate         # Linux/macOS
# venv\Scripts\activate          # Windows

# Install dependencies
pip install -r requirements.txt
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and set your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Get a Gemini API key at: https://aistudio.google.com/app/apikey

### 4. Run Data Ingestion

```bash
# Ingest all JSON datasets into ChromaDB
python scripts/ingest.py

# Expected output:
# ── Ingestion Summary ──────────────────────
#   legal_sections              : 12
#   ipc_sections                : 8
#   legal_cases                 : 6
#   duration_seconds            : 18.4
#   total_documents             : 26
# ────────────────────────────────────────────
```

### 5. Start the API Server

```bash
uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload
```

API docs available at: **http://localhost:8000/docs**

---

## API Reference

### POST /api/v1/query

Submit a cyber law query.

**Request:**
```json
{
  "query": "Someone stole my password and transferred money from my account. What should I do?",
  "session_id": "optional-session-id",
  "top_k": 5
}
```

**Response:**
```json
{
  "success": true,
  "answer": "**1. Identified Issue**\nThis involves identity theft and online financial fraud...\n\n**2. Applicable Laws**\nSection 66C, IT Act 2000 — Identity Theft...\n\n**3. Explanation**\n...\n\n**4. Punishment**\n...\n\n**5. What You Should Do Next**\n...",
  "intent": {
    "label": "financial_fraud",
    "confidence": 0.8912
  },
  "sources": [
    {
      "id": "law_legal_sections_66C_abc123",
      "type": "law",
      "is_real_case": false,
      "section": "66C",
      "severity": "high",
      "rerank_score": 0.9234,
      "rank": 1
    }
  ],
  "meta": {
    "query_log_id": "abc123def456",
    "duration_ms": 1840,
    "model": "gemini-1.5-pro"
  }
}
```

### POST /api/v1/query/stream

Same as above but streams the LLM response as Server-Sent Events.

```javascript
// JavaScript client example
const eventSource = new EventSource('/api/v1/query/stream');
eventSource.onmessage = (e) => {
  if (e.data === '[DONE]') eventSource.close();
  else appendText(e.data);
};
```

### GET /health

Returns health status of all components.

### GET /health/ping

Lightweight liveness probe — returns `{"status": "ok"}`.

---

## Ingesting Your Own PDFs

```bash
# Ingest a text-based PDF (law gazette, judgment)
python scripts/ingest.py --pdf /path/to/gazette.pdf --type law

# Ingest a scanned court order (auto-OCR via Tesseract)
python scripts/ingest.py --pdf /path/to/scanned_order.pdf --type real_case
```

Or programmatically:

```python
from backend.ingestion.ingest_pipeline import IngestPipeline
from pathlib import Path

pipeline = IngestPipeline()
count = pipeline.ingest_pdf(
    pdf_path=Path("path/to/your/document.pdf"),
    doc_type="law",                    # or "real_case" / "scenario"
    metadata_overrides={
        "section": "66F",
        "severity": "critical",
        "keywords": ["cyber terrorism", "critical infrastructure"],
    }
)
print(f"Ingested {count} document chunks.")
```

---

## Adding Your Own JSON Datasets

Your JSON files must match the expected schemas:

**Legal Sections** (`legal_sections.json` / `ipc_sections.json`):
```json
[
  {
    "section": "66C",
    "title": "Identity Theft",
    "description": "Full text of the section...",
    "punishment": "Imprisonment up to 3 years and fine.",
    "keywords": ["identity", "theft", "password"],
    "intent": "identity_theft",
    "severity": "high"
  }
]
```

**Legal Cases** (`legal_cases.json`):
```json
[
  {
    "case_id": "UNIQUE_ID",
    "title": "Case Name",
    "facts": "Facts of the case...",
    "judgment": "Judgment summary...",
    "is_real_case": true,
    "applicable_sections": ["66C", "66D"],
    "keywords": ["fraud", "identity"],
    "intent": "identity_theft",
    "severity": "high"
  }
]
```

**⚠️ Critical:** Set `"is_real_case": false` for any hypothetical or illustrative scenarios. The system prompt strictly prevents these from being cited as real precedents.

---

## Authentication

Authentication is **disabled by default** for local development.

To enable the placeholder token auth:
```env
AUTH_ENABLED=true
AUTH_SECRET_KEY=your-secret-key-at-least-32-characters
```

Then pass your token in requests:
```
Authorization: Bearer your-secret-key
```

### Firebase Google Auth (Future)

The middleware is designed for Firebase plug-in. When ready:

1. Install Firebase Admin SDK: `pip install firebase-admin`
2. Set in `.env`:
   ```env
   FIREBASE_PROJECT_ID=your-firebase-project
   FIREBASE_CREDENTIALS_PATH=/path/to/serviceAccountKey.json
   ```
3. Implement `_verify_firebase_token()` in `api/middleware/auth_middleware.py` (stub is already there with instructions)

No changes to routers or service layer are needed — the middleware contract (`request.state.user_id`) remains the same.

---

## Running Tests

```bash
# All tests
pytest -v

# Backend only
pytest tests/backend/ -v

# API only
pytest tests/api/ -v

# With coverage
pytest --cov=backend --cov=api --cov-report=html
```

---

## Metadata Schema Reference

Every document in ChromaDB carries this metadata:

| Field | Type | Values | Purpose |
|-------|------|---------|---------|
| `type` | str | `law` / `real_case` / `scenario` / `intent` | Source type for LLM prompt |
| `is_real_case` | bool | `true` / `false` | Prevents fake cases being cited as real |
| `section` | str | e.g. `"66C"` | Law section or case ID |
| `keywords` | list[str] | e.g. `["fraud","identity"]` | Retrieval hints |
| `intent` | str | e.g. `"identity_theft"` | Links to intent detection |
| `severity` | str | `low` / `medium` / `high` / `critical` | Displayed in response |
| `source_file` | str | file path | Provenance tracking |

---

## Retrieval Priority

Results are always sorted:

```
Priority 1 → LAW          (authoritative, always first)
Priority 2 → REAL_CASE    (citeable precedent)
Priority 3 → SCENARIO     (illustrative only)
```

Within each priority tier, cross-encoder rerank scores determine the final order.

---

## System Prompt Rules (Summary)

The LLM is bound by strict rules at every query:

- ✅ Answer **only** from retrieved context
- ✅ Cite section numbers from `[SOURCE TYPE: LAW]` documents
- ✅ Cite `[SOURCE TYPE: REAL_CASE]` documents as real precedents only when `[IS REAL CASE: True]`
- ❌ Never present `[IS REAL CASE: False]` documents as real cases — must say "illustrative example only"
- ❌ Never hallucinate or extrapolate beyond context
- ✅ Always output in the 5-section structured format
- ✅ Always end with the educational disclaimer

---

## Deployment

### Docker (Recommended)

```dockerfile
FROM python:3.11-slim

RUN apt-get update && apt-get install -y tesseract-ocr && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Pre-ingest data at build time (optional)
RUN python scripts/ingest.py

CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
```

```bash
docker build -t cyberlaw-rag .
docker run -p 8000:8000 --env-file .env cyberlaw-rag
```

### Production Checklist

- [ ] Set `AUTH_ENABLED=true` and a strong `AUTH_SECRET_KEY`
- [ ] Configure `CORS_ORIGINS` to your actual frontend domains
- [ ] Set `API_RELOAD=false`
- [ ] Use `API_WORKERS=2` or more (note: ChromaDB PersistentClient is not multiprocess-safe; use `API_WORKERS=1` or switch to ChromaDB HTTP client for multi-worker)
- [ ] Mount `chroma_db/` and `cyberlaw_logs.db` as persistent volumes in Docker
- [ ] Set `LOG_LEVEL=WARNING` in production
- [ ] Add HTTPS via a reverse proxy (Nginx/Caddy)

---

## Extending the System

### Add a New Intent

1. Add entry to `data/raw/query_intents.json`
2. Re-run ingestion: `python scripts/ingest.py`
3. IntentMatcher auto-picks it up on next restart

### Add a New Data Source

1. Place JSON file in `data/raw/`
2. Add a loader entry in `backend/ingestion/ingest_pipeline.py`
3. Re-run ingestion

### Swap the LLM

Replace `GeminiClient` in `backend/llm/gemini_client.py` with any LangChain-compatible chat model. The `RAGService` calls only `.agenerate()` and `.astream()` — no other changes needed.

### Swap the Embedding Model

Update `EMBEDDING_MODEL_NAME` in `.env`. Then **re-ingest all documents** (embeddings must be regenerated for the new model).

---

## Cybercrime Reporting Resources (India)

- **National Cybercrime Reporting Portal:** https://cybercrime.gov.in
- **Cybercrime Helpline:** 1930
- **CERT-In:** https://cert-in.org.in
- **IT Act, 2000 (Full text):** https://indiacode.nic.in
