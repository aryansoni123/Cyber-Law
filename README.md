
https://github.com/user-attachments/assets/9a8cfd49-9274-43d1-baca-650c111b5d54


# ⚖️ CyberLex - Indian Cyber Law RAG Assistant

A complete Retrieval-Augmented Generation (RAG) system specifically focused on Indian Cyber Laws. The application enables users to ask questions related to cybercrime and receive highly accurate, structured answers powered by Google's Gemini, combined with authoritative local law retrieval to prevent LLM hallucinations.

The system is separated into a Python-based FastAPI backend (`cyberlaw_rag`) and a React-based frontend (`Frontend`).

---

## 🏛️ System Architecture 

### 1. The Multi-Stage Retrieval Engine (Backend)
When a user submits a query, the backend utilizes several sub-systems to fetch the exact context needed for Gemini to author an answer:
*   **Vector Search (ChromaDB):** Converts the incoming text query into vector embeddings via local HuggingFace embedding models. It searches against a pre-loaded local vector database containing the IT Act 2000, IPC Sections, and real-world legal precedent cases.
*   **Intent Matching (`IntentMatcher`):** Classifies the core intent of the user's query (e.g., classifying a prompt as "identity_theft" or "financial_fraud") to aid the database search and structure the severity logic.
*   **Cross-Encoder Re-Ranking (`RetrievalPipeline`):** Because simple vector similarity is sometimes noisy, a secondary cross-encoder model re-scores the retrieved documents. **[LAW]** documents forcefully override regular illustrative cases to be prioritized as the authoritative sources.

### 2. Large Language Model Handling (`GeminiClient`)
The system does not let the LLM freely chat. 
*   **Prompt Injection:** The retrieved sections (ChromaDB results) are forcefully injected into a strict system prompt.
*   **Response Formatting:** The LLM is commanded to exclusively output markdown in a hard-coded 5-section format: *Identified Issue, Applicable Laws, Explanation, Punishment, and Next Steps*. 
*   **Hallucination Prevention:** The LLM is explicitly barred from presenting "illustrative scenarios" as real laws, enforcing the use of cited legal sections.

### 3. Application API (`FastAPI`)
The networking layer sits on top of the RAG service. It exposes endpoints for regular JSON polling as well as **Server-Sent Events (SSE)** for real-time streaming of the Gemini output. It also includes local SQLite-based logging to track query interactions and processing durations.

### 4. The Client Interface (`Frontend`)
The user interface is built using **React** and **Vite**.
*   **State Management:** Handled efficiently without excessive prop-drilling.
*   **Responsive Styling:** Built with TailwindCSS and Vanilla CSS, offering a clean, modern aesthetic.
*   **Animations:** Interfaces are animated using `framer-motion`, giving a fluid, dynamic user experience during chat interactions.
*   **Markdown Parsing:** Custom renderer elements carefully parse the LLM's structured markdown (including code blocks and bolding) stream-by-stream as it is received from the SSE backend pipeline.

---

## 📂 Codebase Structure

```text
/
├── Frontend/                 # React + Vite Client
│   ├── src/
│   │   ├── api/              # Queries and Types for interacting with FastAPI
│   │   ├── components/       # Chat UI, Layouts, Topbar, Typing Indicators
│   │   └── ...               # Tailwind config, index.css, app structure
│   └── package.json          # Node dependencies
│
└── cyberlaw_rag/             # Python + FastAPI Backend
    ├── api/                  # FastAPI App, Routers, Middleware, CORS config
    ├── backend/
    │   ├── db/               # SQLite Logger logic
    │   ├── ingestion/        # Document loaders (JSON, PDF OCR via Tesseract)
    │   ├── intent/           # Query intent JSON and matcher logic
    │   ├── llm/              # Gemini Client and Prompt Definitions
    │   ├── retrieval/        # RAG Pipeline and cross-encoder logic
    │   └── vectordb/         # ChromaDB persistence logic
    ├── data/                 # Raw datasets (IT act JSON, scraped cases)
    ├── chroma_db/            # (Auto-generated) Vector DB local volume
    ├── scripts/              # Ingestion utilities for adding new PDFs/JSONs
    └── requirements.txt      # Python dependencies
```

---

## 🚀 Local Development Setup

### 1. Starting the Backend (`cyberlaw_rag`)
1. Navigate into the backend directory.
   ```bash
   cd cyberlaw_rag
   ```
2. Set up your Python virtual environment and install dependencies.
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Configure your API keys. Copy the `.env.example` to `.env` and add your Gemini API Key.
   ```bash
   cp .env.example .env
   ```
4. Optional: If `chroma_db` is empty, run the data ingestion script to populate it:
   ```bash
   python scripts/ingest.py
   ```
5. Start the FastAPI Server.
   ```bash
   uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   *The backend will be available at `http://localhost:8000`. You can view the API documentation at `http://localhost:8000/docs`.*

### 2. Starting the Frontend (`Frontend`)
1. Open a new terminal and navigate to the frontend directory.
   ```bash
   cd Frontend
   ```
2. Install all node modules.
   ```bash
   npm install
   ```
3. Start the Vite development server.
   ```bash
   npm run dev
   ```
   *The frontend application will start and will proxy its requests heavily relying on the FastAPI service running simultaneously on port 8000.*

---

## 📚 Adding New Data
The RAG database can be extended locally using the built-in ingestion tools. It natively supports appending existing JSON sets and importing Scanned PDF Court orders via Tesseract OCR.

```bash
# From within the cyberlaw_rag directory:
# Example: Adding a new scanned court order document automatically processed via Tessearact OCR.
python scripts/ingest.py --pdf /path/to/order.pdf --type real_case
```

## 🚀 Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for the exact Vercel + Render setup, including the required environment variables.
