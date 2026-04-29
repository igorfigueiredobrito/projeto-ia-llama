import sqlite3
import os
import uuid
from datetime import datetime

DB_FILE = os.path.join(os.path.dirname(__file__), 'chat_history.db')

def get_db():
    conn = sqlite3.connect(DB_FILE, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    # Table for chat sessions
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            title TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Try to add is_pinned column if it doesn't exist (migration)
    try:
        cursor.execute('ALTER TABLE sessions ADD COLUMN is_pinned INTEGER DEFAULT 0')
    except sqlite3.OperationalError:
        pass # Column already exists
    
    # Table for messages inside a session
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            session_id TEXT,
            role TEXT,
            content TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (session_id) REFERENCES sessions (id)
        )
    ''')
    
    conn.commit()
    conn.close()

def create_session(title="Nova Conversa"):
    conn = get_db()
    cursor = conn.cursor()
    session_id = str(uuid.uuid4())
    cursor.execute(
        "INSERT INTO sessions (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
        (session_id, title, datetime.now(), datetime.now())
    )
    conn.commit()
    conn.close()
    return session_id

def get_sessions():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, created_at, updated_at, COALESCE(is_pinned, 0) as is_pinned FROM sessions ORDER BY is_pinned DESC, updated_at DESC")
    sessions = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return sessions

def rename_session(session_id, title):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE sessions SET title = ?, updated_at = ? WHERE id = ?", (title, datetime.now(), session_id))
    conn.commit()
    conn.close()

def toggle_pin_session(session_id, is_pinned):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE sessions SET is_pinned = ?, updated_at = ? WHERE id = ?", (1 if is_pinned else 0, datetime.now(), session_id))
    conn.commit()
    conn.close()

def get_session(session_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, created_at, updated_at FROM sessions WHERE id = ?", (session_id,))
    session = cursor.fetchone()
    conn.close()
    return dict(session) if session else None

def delete_session(session_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM messages WHERE session_id = ?", (session_id,))
    cursor.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
    conn.commit()
    conn.close()

def add_message(session_id, role, content):
    conn = get_db()
    cursor = conn.cursor()
    message_id = str(uuid.uuid4())
    now = datetime.now()
    cursor.execute(
        "INSERT INTO messages (id, session_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
        (message_id, session_id, role, content, now)
    )
    # Update session's updated_at
    cursor.execute("UPDATE sessions SET updated_at = ? WHERE id = ?", (now, session_id))
    
    # Auto-generate title if this is the first user message
    if role == "user":
        cursor.execute("SELECT COUNT(*) FROM messages WHERE session_id = ? AND role = 'user'", (session_id,))
        count = cursor.fetchone()[0]
        if count == 1:
            # First user message, set it as title (up to 30 chars)
            title = content[:30] + "..." if len(content) > 30 else content
            cursor.execute("UPDATE sessions SET title = ? WHERE id = ?", (title, session_id))
            
    conn.commit()
    conn.close()
    return message_id

def get_messages(session_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, role, content, created_at FROM messages WHERE session_id = ? ORDER BY created_at ASC", (session_id,))
    messages = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return messages
