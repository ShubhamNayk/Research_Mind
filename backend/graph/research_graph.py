import os
from typing import TypedDict, List
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_community.tools.tavily_search import TavilySearchResults
from langchain_core.documents import Document

from memory.db import get_db_path
from rag.ingestion import get_retriever

# ── State ──────────────────────────────────────────────────────────────────────

class ResearchState(TypedDict):
    query: str
    web_results: List[dict]
    rag_results: List[str]
    web_summary: str
    rag_summary: str
    final_summary: str
    sources: List[str]
    status: str

# ── LLM & Tools ───────────────────────────────────────────────────────────────

def get_llm():
    return ChatGroq(
        model="llama-3.1-8b-instant",
        temperature=0,
        streaming=True,
        groq_api_key=os.getenv("GROQ_API_KEY")
    )

def get_search_tool():
    return TavilySearchResults(max_results=5)

# ── Agent Nodes ───────────────────────────────────────────────────────────────

def web_search_agent(state: ResearchState) -> ResearchState:
    search = get_search_tool()
    results = search.invoke(state["query"])
    sources = [r.get("url", "") for r in results if r.get("url")]
    return {**state, "web_results": results, "sources": sources, "status": "🌐 Web search complete"}

def rag_agent(state: ResearchState) -> ResearchState:
    try:
        retriever = get_retriever(k=4)
        docs: List[Document] = retriever.invoke(state["query"])
        rag_texts = [d.page_content for d in docs]
        return {**state, "rag_results": rag_texts, "status": "📄 Document retrieval complete"}
    except Exception:
        return {**state, "rag_results": [], "status": "📄 No documents found"}

def web_summarizer_agent(state: ResearchState) -> ResearchState:
    llm = get_llm()
    if not state.get("web_results"):
        return {**state, "web_summary": "No web results found.", "status": "📝 Web summary skipped"}
    web_text = "\n\n".join([
        f"Source: {r.get('url', 'unknown')}\n{r.get('content', '')}"
        for r in state["web_results"]
    ])
    messages = [
        SystemMessage(content="You are a research assistant. Summarize the web search results clearly and concisely."),
        HumanMessage(content=f"Query: {state['query']}\n\nWeb Results:\n{web_text}\n\nWrite a detailed summary.")
    ]
    response = llm.invoke(messages)
    return {**state, "web_summary": response.content, "status": "📝 Web summary done"}

def rag_summarizer_agent(state: ResearchState) -> ResearchState:
    llm = get_llm()
    if not state.get("rag_results"):
        return {**state, "rag_summary": "No document context found.", "status": "📚 Document summary skipped"}
    rag_text = "\n\n".join(state["rag_results"])
    messages = [
        SystemMessage(content="You are a research assistant. Summarize the document excerpts relevant to the query."),
        HumanMessage(content=f"Query: {state['query']}\n\nDocument Excerpts:\n{rag_text}\n\nWrite a focused summary.")
    ]
    response = llm.invoke(messages)
    return {**state, "rag_summary": response.content, "status": "📚 Document summary done"}

def final_summarizer_agent(state: ResearchState) -> ResearchState:
    llm = get_llm()
    messages = [
        SystemMessage(content="""You are a senior research analyst.
Combine the web research and document research into one comprehensive, well-structured report.
Use markdown formatting with headers. Include key findings, insights, and a conclusion."""),
        HumanMessage(content=f"""
Research Query: {state['query']}

## Web Research Summary:
{state.get('web_summary', 'N/A')}

## Document Research Summary:
{state.get('rag_summary', 'N/A')}

Write the final comprehensive research report.
""")
    ]
    response = llm.invoke(messages)
    return {**state, "final_summary": response.content, "status": "✅ Research complete!"}

# ── Build Graph ────────────────────────────────────────────────────────────────

def build_graph():
    # MemorySaver works with all langgraph versions — no SQLite import issues
    # Sessions are still saved to SQLite via our own db.py
    memory = MemorySaver()

    graph = StateGraph(ResearchState)
    graph.add_node("web_search", web_search_agent)
    graph.add_node("rag_retrieval", rag_agent)
    graph.add_node("web_summarizer", web_summarizer_agent)
    graph.add_node("rag_summarizer", rag_summarizer_agent)
    graph.add_node("final_summarizer", final_summarizer_agent)

    graph.set_entry_point("web_search")
    graph.add_edge("web_search", "rag_retrieval")
    graph.add_edge("rag_retrieval", "web_summarizer")
    graph.add_edge("web_summarizer", "rag_summarizer")
    graph.add_edge("rag_summarizer", "final_summarizer")
    graph.add_edge("final_summarizer", END)

    return graph.compile(checkpointer=memory)

_graph = None

def get_graph():
    global _graph
    if _graph is None:
        _graph = build_graph()
    return _graph