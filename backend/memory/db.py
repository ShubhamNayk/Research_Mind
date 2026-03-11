import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "database", "sessions.db")
DB_PATH = os.path.abspath(DB_PATH)

def get_db_path():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    return DB_PATH

def init_sessions_table():
    """Create a sessions metadata table (separate from LangGraph checkpoints)."""
    conn = sqlite3.connect(get_db_path())
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS research_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            thread_id TEXT UNIQUE NOT NULL,
            query TEXT NOT NULL,
            summary TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

def save_session(thread_id: str, query: str, summary: str = ""):
    conn = sqlite3.connect(get_db_path())
    cursor = conn.cursor()
    cursor.execute("""
        INSERT OR REPLACE INTO research_sessions (thread_id, query, summary)
        VALUES (?, ?, ?)
    """, (thread_id, query, summary))
    conn.commit()
    conn.close()

def get_all_sessions():
    conn = sqlite3.connect(get_db_path())
    cursor = conn.cursor()
    cursor.execute("SELECT thread_id, query, summary, created_at FROM research_sessions ORDER BY created_at DESC LIMIT 20")
    rows = cursor.fetchall()
    conn.close()
    return [{"thread_id": r[0], "query": r[1], "summary": r[2], "created_at": r[3]} for r in rows]

def get_session(thread_id: str):
    conn = sqlite3.connect(get_db_path())
    cursor = conn.cursor()
    cursor.execute("SELECT thread_id, query, summary, created_at FROM research_sessions WHERE thread_id=?", (thread_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return {"thread_id": row[0], "query": row[1], "summary": row[2], "created_at": row[3]}
    return None
