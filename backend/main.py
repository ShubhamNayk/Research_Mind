import os
import uuid
import json
import asyncio
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from graph.research_graph import get_graph
from memory.db import init_sessions_table, save_session, get_all_sessions, get_session
from rag.ingestion import ingest_pdf, UPLOAD_PATH

# ── Setup ──────────────────────────────────────────────────────────────────────

app = FastAPI(title="ResearchMind AI", version="1.0.0")

allowed_origins = [
    os.getenv("FRONTEND_URL", "http://localhost:5173"),
    "http://localhost:3000",
]
# Support multiple Vercel preview URLs
if os.getenv("EXTRA_CORS_ORIGINS"):
    allowed_origins.extend(os.getenv("EXTRA_CORS_ORIGINS").split(","))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(UPLOAD_PATH, exist_ok=True)

@app.on_event("startup")
async def startup():
    init_sessions_table()
    print("✅ ResearchMind AI started")
    print("📊 LangSmith tracing:", os.getenv("LANGCHAIN_TRACING_V2"))
    print("📁 DB path ready")

# ── Models ─────────────────────────────────────────────────────────────────────

class ResearchRequest(BaseModel):
    query: str
    thread_id: str | None = None

# ── Health ─────────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"message": "ResearchMind AI is running 🚀", "langsmith": bool(os.getenv("LANGCHAIN_API_KEY"))}

@app.get("/health")
async def health():
    return {"status": "ok"}

# ── STREAMING Research Endpoint ────────────────────────────────────────────────

@app.post("/research/stream")
async def stream_research(request: ResearchRequest):
    """
    Main endpoint. Streams agent progress and final results using SSE.
    Each SSE event is a JSON object with { type, data } structure.
    """
    thread_id = request.thread_id or str(uuid.uuid4())
    graph = get_graph()

    async def event_generator():
        try:
            # Send thread_id first so frontend can track session
            yield f"data: {json.dumps({'type': 'thread_id', 'data': thread_id})}\n\n"
            await asyncio.sleep(0.01)

            config = {"configurable": {"thread_id": thread_id}}
            initial_state = {
                "query": request.query,
                "web_results": [],
                "rag_results": [],
                "web_summary": "",
                "rag_summary": "",
                "final_summary": "",
                "sources": [],
                "status": "🔍 Starting research..."
            }

            # Stream through each node
            async for chunk in graph.astream(initial_state, config=config):
                for node_name, node_output in chunk.items():
                    # Send status update
                    status = node_output.get("status", f"Running {node_name}...")
                    yield f"data: {json.dumps({'type': 'status', 'data': status, 'node': node_name})}\n\n"
                    await asyncio.sleep(0.05)

                    # Stream final summary as it arrives
                    if node_name == "final_summarizer" and node_output.get("final_summary"):
                        final = node_output["final_summary"]
                        sources = node_output.get("sources", [])

                        # Send summary in chunks to simulate streaming
                        words = final.split(" ")
                        buffer = ""
                        for i, word in enumerate(words):
                            buffer += word + " "
                            if len(buffer) > 50:
                                yield f"data: {json.dumps({'type': 'summary_chunk', 'data': buffer})}\n\n"
                                buffer = ""
                                await asyncio.sleep(0.03)
                        if buffer:
                            yield f"data: {json.dumps({'type': 'summary_chunk', 'data': buffer})}\n\n"

                        # Send sources
                        yield f"data: {json.dumps({'type': 'sources', 'data': sources})}\n\n"

                        # Save to SQLite
                        save_session(thread_id, request.query, final[:500])

            yield f"data: {json.dumps({'type': 'done', 'data': 'Research complete!'})}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'data': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

# ── Sessions (SQLite) ──────────────────────────────────────────────────────────

@app.get("/sessions")
async def list_sessions():
    """Returns all past research sessions from SQLite."""
    sessions = get_all_sessions()
    return {"sessions": sessions}

@app.get("/sessions/{thread_id}")
async def get_session_detail(thread_id: str):
    session = get_session(thread_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Also get full state from LangGraph checkpointer
    graph = get_graph()
    config = {"configurable": {"thread_id": thread_id}}
    try:
        state = graph.get_state(config)
        full_summary = state.values.get("final_summary", "")
        sources = state.values.get("sources", [])
        session["full_summary"] = full_summary
        session["sources"] = sources
    except Exception:
        session["full_summary"] = session.get("summary", "")
        session["sources"] = []

    return session

# ── PDF Upload & RAG ───────────────────────────────────────────────────────────

@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """Upload a PDF for RAG. Chunks and embeds it into ChromaDB."""
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    file_path = os.path.join(UPLOAD_PATH, file.filename)
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)

    try:
        chunks = ingest_pdf(file_path, file.filename)
        return {
            "message": f"✅ Successfully ingested '{file.filename}'",
            "chunks": chunks,
            "filename": file.filename
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")

@app.get("/documents")
async def list_documents():
    """List all uploaded documents."""
    files = []
    if os.path.exists(UPLOAD_PATH):
        files = [f for f in os.listdir(UPLOAD_PATH) if f.endswith(".pdf")]
    return {"documents": files}
