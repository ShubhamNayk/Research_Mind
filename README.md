# 🔍 ResearchMind AI

A production-ready **Multi-Agent Research Assistant** built with LangGraph, LangChain, and LangSmith.

> Built after completing the CampusX AI/ML series — demonstrating real agentic AI concepts in a deployable web app.

---

## ✨ Features

| Concept | Implementation |
|---|---|
| **Multi-Agent** | Supervisor → WebSearch → RAG → Summarizer pipeline |
| **Streaming** | Real-time SSE token streaming from FastAPI to React |
| **Persistence** | SQLite via LangGraph SqliteSaver checkpointer |
| **RAG** | Upload PDFs → ChromaDB → retrieved during research |
| **Tool Calling** | Tavily web search tool integrated into LangGraph |
| **Observability** | Full LangSmith tracing of every agent run |

---

## 🚀 Quick Start (Local)

### Step 1 — Get your API Keys

| Service | URL | Cost |
|---|---|---|
| Groq   | https://console.groq.com                | ✅ Yes (completely free) |
| Tavily | https://tavily.com | Free tier (1000 searches/month) |
| LangSmith | https://smith.langchain.com | Free tier |

### Step 2 — Backend Setup

```bash
cd backend

# Copy environment file
cp .env.example .env

# Open .env and fill in your keys:
# GROQ_API_KEY=gsk_...
# TAVILY_API_KEY=tvly-...
# LANGCHAIN_API_KEY=ls__...

# Create virtual environment
python -m venv venv

# Activate it:
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the backend
uvicorn main:app --reload --port 8000
```

Backend runs at: http://localhost:8000
API docs at: http://localhost:8000/docs

### Step 3 — Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run the frontend
npm run dev
```

Frontend runs at: http://localhost:5173

### Step 4 — Open the app

Go to http://localhost:5173 and start researching! 🎉

---

## 📊 LangSmith Observability — COMPLETE GUIDE

LangSmith shows you EVERY call your agents make — LLM calls, tool calls, token usage, latency, errors.

### Setup LangSmith (5 minutes)

1. Go to https://smith.langchain.com
2. Sign up for free
3. Click **Settings** (top right) → **API Keys**
4. Click **Create API Key** → copy it
5. Create a **Project** → name it `researchmind-ai`
6. Add to your `backend/.env`:

```env
LANGCHAIN_TRACING_V2=true
LANGCHAIN_API_KEY=ls__your_key_here
LANGCHAIN_PROJECT=researchmind-ai
LANGCHAIN_ENDPOINT=https://api.smith.langchain.com
```

**That's it.** No code changes needed. LangSmith auto-traces everything.

### What you'll see in LangSmith

After running a research query, go to https://smith.langchain.com:

```
Run Trace:
└── ResearchGraph (LangGraph)
    ├── web_search_agent
    │   └── TavilySearch (tool call)
    │       ├── Input: "your query"
    │       └── Output: [5 web results]
    ├── rag_agent
    │   └── ChromaDB retrieval
    ├── web_summarizer_agent
    │   └── ChatOpenAI (gpt-4o-mini)
    │       ├── Tokens: 1,234 input / 456 output
    │       └── Latency: 2.3s
    ├── rag_summarizer_agent
    │   └── ChatOpenAI (gpt-4o-mini)
    └── final_summarizer_agent
        └── ChatOpenAI (gpt-4o-mini)
```

### LangSmith Features to Explore

- **Traces** — See every single agent run with full input/output
- **Feedback** — Rate responses to build evaluation datasets
- **Playground** — Re-run any prompt with different parameters
- **Datasets** — Build test suites from real production runs
- **Monitor** — Track token costs and latency over time

---

## 🗄️ SQLite Database — How It Works

SQLite stores two things:

### 1. Research Sessions (your custom table)
```sql
research_sessions (
    id, thread_id, query, summary, created_at
)
```
- Saves every research query + summary
- Visible in the **Session History** sidebar
- File location: `backend/database/sessions.db`

### 2. LangGraph Checkpoints (automatic)
- LangGraph automatically saves the full agent state after each step
- You can resume any session by passing the same `thread_id`
- This is LangGraph's **persistence** feature

### Viewing the database

```bash
# Install SQLite browser (optional GUI)
# Or use command line:

cd backend
python3 -c "
import sqlite3
conn = sqlite3.connect('database/sessions.db')
for row in conn.execute('SELECT * FROM research_sessions'):
    print(row)
"
```

---

## 🚢 Deployment

### Option A: Docker Compose (Recommended — Deploy anywhere)

```bash
# 1. Fill in backend/.env with your real API keys

# 2. Build and run everything
docker-compose up --build

# App runs at http://localhost:80
```

Deploy to any VPS (DigitalOcean, AWS EC2, Hetzner):
```bash
# On your server:
git clone your-repo
cd researchmind-ai
# Edit backend/.env with real keys
docker-compose up --build -d
```

### Option B: Deploy Frontend to Vercel (Free)

```bash
cd frontend
npm run build

# Deploy to Vercel
npx vercel deploy --prod
```

Set environment variable in Vercel:
```
VITE_API_URL=https://your-backend-url.com
```

### Option C: Deploy Backend to Render.com (Free tier)

1. Push to GitHub
2. Go to https://render.com → New Web Service
3. Connect your repo → select `backend/` folder
4. Build command: `pip install -r requirements.txt`
5. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
6. Add environment variables (your API keys)

---

## 🏗️ Project Structure

```
researchmind-ai/
├── backend/
│   ├── main.py                 # FastAPI + SSE streaming endpoints
│   ├── graph/
│   │   └── research_graph.py   # LangGraph StateGraph (all agents)
│   ├── memory/
│   │   └── db.py               # SQLite helper functions
│   ├── rag/
│   │   └── ingestion.py        # PDF → ChromaDB pipeline
│   ├── database/               # Auto-created: SQLite + ChromaDB files
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx             # Main layout
│   │   ├── hooks/useStream.js  # SSE streaming hook
│   │   └── components/
│   │       ├── SearchBar.jsx
│   │       ├── StatusTracker.jsx   # Live agent progress
│   │       ├── ResearchResult.jsx  # Markdown report
│   │       ├── DocumentUpload.jsx  # PDF upload for RAG
│   │       └── SessionHistory.jsx  # SQLite sessions
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## 🎓 Learning Journey

Built after completing **CampusX's complete AI/ML video series**.

This project demonstrates practical implementation of:
- ✅ LangGraph StateGraph with multiple agent nodes
- ✅ LangChain tools (Tavily search, ChromaDB retriever)
- ✅ Real-time streaming with Server-Sent Events (SSE)
- ✅ RAG pipeline (PDF ingestion → embedding → retrieval)
- ✅ SQLite persistence with LangGraph checkpointing
- ✅ LangSmith observability and tracing
- ✅ Production deployment with Docker + Nginx

---

## ❓ Troubleshooting

**"GROQ_API_KEY not set" error**
→ Make sure you copied .env.example to .env and filled in your GROQ_API_KEY

**"TavilySearch" error**
→ Get free key at https://tavily.com — takes 1 minute

**Frontend can't connect to backend**
→ Make sure backend is running on port 8000 first

**ChromaDB error on first upload**
→ Try: `pip install chromadb --upgrade`

**LangSmith not showing traces**
→ Verify `LANGCHAIN_TRACING_V2=true` is in your `.env` (not .env.example)
