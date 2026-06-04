# 📊 FiscalReport

### Enterprise Financial Research Copilot

FiscalReport is a full-stack **Financial Research Copilot** designed to analyze corporate financial documents including:

* 10-K Reports
* 10-Q Reports
* Earnings Call Transcripts
* Investor Presentations

The platform leverages an advanced **Retrieval-Augmented Generation (RAG)** architecture featuring multi-stage retrieval, metadata-aware search, LLM reranking, inline citations, and automated financial metric extraction.

---

# 📸 Dashboard & Interface Previews

## 🎛️ Main Analytics Dashboard

![Dashboard](screenshots/Dashboard.png)

## 📤 Multi-File Upload & Ingestion Portal

![Upload Portal](screenshots/upload_portal.png)

## 💬 AI Research Copilot Chat

![Research Chat](screenshots/research_chat.png)

## ⚔️ Side-by-Side Company Comparison

![Company Comparison](screenshots/company_comparision.png)

## 📈 Core Financial Metrics Analysis

![Financial Analysis](screenshots/financial_analysis.png)

---

# 🚀 Key Features

## 📂 Document Upload & Ingestion

* Sleek multi-file drag-and-drop interface
* Asynchronous PDF ingestion pipeline
* Server-side text extraction using **PyMuPDF**
* Metadata-aware document registration

---

## 🧠 Intelligent Sliding-Window Chunking

* Page-by-page extraction
* Overlapping sentence-aware chunking
* Preserves financial context across chunks
* Optimized for semantic retrieval

---

## 🔍 Advanced Multi-Stage RAG Pipeline

### Query Rewriting

* Expands acronyms and ticker symbols
* Resolves corporate shorthand
* Improves semantic retrieval quality

### Metadata Filtering

Searches can be scoped by:

* Company
* Fiscal Year
* Quarter
* Document Type

This prevents context contamination between filings.

### LLM-Based Reranking

1. Retrieve Top 15 chunks from vector search
2. Evaluate relevance using an LLM
3. Select Top 5 context fragments
4. Build an optimized answer prompt

### Inline Citations

* Generates references such as `[1]`, `[2]`
* Maps citations directly to source passages
* Supports hover cards and modal previews

---

## ⚖️ Symmetrical Company Comparison

Designed to prevent vector retrieval bias.

Features:

* Independent retrieval pipelines per company
* Balanced context generation
* Unified comparative answer synthesis

---

## 📊 Automated Financial Metric Extraction

Automatically extracts and caches:

* Revenue
* Operating Income
* Net Income
* Earnings Per Share (EPS)
* Operating Cash Flow

Metrics are stored in SQLite and visualized instantly.

---

## 🎨 Modern User Experience

* Developer-focused dark theme
* Responsive design
* Interactive dashboards
* Recharts-powered visualizations

---

# 🏗️ System Architecture

```mermaid
graph TD

    %% Styling
    classDef frontend fill:#1e1e2f,stroke:#61dafb,stroke-width:2px,color:#fff;
    classDef backend fill:#1e293b,stroke:#38bdf8,stroke-width:2px,color:#fff;
    classDef storage fill:#14532d,stroke:#4ade80,stroke-width:2px,color:#fff;
    classDef ai fill:#3b0764,stroke:#c084fc,stroke-width:2px,color:#fff;

    %% Ingestion Stream
    User[User / Client UI] -->|1. Upload File & Metadata| UploadAPI[FastAPI /upload]

    UploadAPI -->|2. Register Pending State| SQLite[(SQLite Metadata DB)]
    UploadAPI -->|3. Trigger Ingest Task| BGTask[FastAPI BackgroundTask]

    BGTask -->|4. Parse Page-by-Page| PyMuPDF[PyMuPDF / fitz]
    PyMuPDF -->|5. Overlapping Sentence Split| Chunker[Intelligent Chunker]
    Chunker -->|6. Generate Embeddings| EmbedModel[text-embedding-3-small]
    EmbedModel -->|7. Store Vectors| ChromaDB[(ChromaDB Vector DB)]

    BGTask -->|8. Extract Core Metrics| MetricsParser[GPT-4o Metrics Parser]
    MetricsParser -->|9. Cache Figures| SQLite

    %% Query Stream
    User -->|10. Submit Query & Filters| ChatAPI[FastAPI /chat]

    ChatAPI -->|11. Expand Abbreviations| Rewriter[GPT-4o Query Rewriter]
    Rewriter -->|12. Scoped Metadata Search| ChromaDB

    ChromaDB -->|13. Return Top 15 Chunks| Evaluator[GPT-4o Evaluator / Reranker]
    Evaluator -->|14. Select Top 5 Contexts| QAEngine[GPT-4o QA Engine]

    QAEngine -->|15. Generate Answer + Citations| Formatter[Response Formatter]
    Formatter -->|16. JSON Stream| User

    class User frontend;
    class UploadAPI,ChatAPI,BGTask,Chunker,Formatter backend;
    class SQLite,ChromaDB storage;
    class PyMuPDF,EmbedModel,MetricsParser,Rewriter,Evaluator,QAEngine ai;
```

---

# 🛠️ Technology Stack

## Frontend

* React
* TypeScript
* Tailwind CSS
* Recharts
* Lucide Icons
* React Context API

## Backend

* FastAPI
* SQLAlchemy
* PyMuPDF

## Vector Database

* ChromaDB

## Embeddings

* OpenAI `text-embedding-3-small`
* 1536-dimensional vectors

## Large Language Models

* OpenAI `gpt-4o`

---

# 💻 Local Setup & Installation

## Backend Setup

### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv
```

### 2. Activate Environment

**Windows**

```bash
.\venv\Scripts\activate
```

**macOS / Linux**

```bash
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file:

```env
OPENAI_API_KEY=sk-proj-your-openai-key
```

### 5. Start FastAPI Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend:

```text
http://localhost:8000
```

Swagger Docs:

```text
http://localhost:8000/docs
```

---

## Frontend Setup

### Install Dependencies

```bash
cd frontend
npm install
```

### Run Development Server

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

---

# 🐳 Docker Deployment

Build and run the entire stack:

```bash
docker-compose up --build
```

## Prerequisites

Ensure:

```text
backend/.env
```

Contains:

```env
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
```

## Application URL

```text
http://localhost:3000
```

---

# 🌟 Future Enhancements

* PostgreSQL + Redis architecture
* Multi-user authentication
* Role-Based Access Control (RBAC)
* Streaming responses
* PDF annotation support
* Financial trend forecasting
* Analyst note generation
* PDF/Excel export support
* Kubernetes deployment
* Multi-tenant architecture

---

# 📄 License

This project is intended for:

* Educational purposes
* Research projects
* Portfolio demonstrations

Feel free to extend and adapt it for production deployments.

---

# 👨‍💻 Author

Built as a modern Financial Research Copilot demonstrating:

* Advanced RAG Systems
* LLM Engineering
* FastAPI
* React
* Vector Search
* Financial Document Intelligence
* Enterprise AI Architecture

<p align="center">
  <img src="screenshots/logo.png" width="200"/>
</p>

<h1 align="center">FiscalReport</h1>

<p align="center">
  AI-Powered Financial Research Copilot
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-blue?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/FastAPI-Backend-green?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/OpenAI-GPT--4o-purple?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/RAG-Advanced-orange?style=for-the-badge"/>
</p>
