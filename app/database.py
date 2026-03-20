"""
SQLite database for persisting analysis results.

Uses Python's built-in sqlite3 module — no extra dependencies required.
Database file is stored at project root as `onboarding.db`.
"""

import sqlite3
import json
import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[1] / "onboarding.db"


def _get_connection() -> sqlite3.Connection:
    """Get a database connection, creating the DB and table if needed."""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("""
        CREATE TABLE IF NOT EXISTS analyses (
            id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            candidate_name TEXT DEFAULT 'Unknown',
            role_title TEXT DEFAULT '',
            request_summary TEXT DEFAULT '',
            response_json TEXT NOT NULL
        )
    """)
    conn.commit()
    return conn


def save_analysis(response_data: Dict[str, Any]) -> str:
    """
    Save an analysis result to the database.

    Args:
        response_data: The full analysis response dict.

    Returns:
        The generated analysis ID.
    """
    analysis_id = str(uuid.uuid4())[:8]
    now = datetime.now(timezone.utc).isoformat()

    candidate_name = response_data.get("candidate_name", "Unknown")
    role_title = response_data.get("role_title", "")

    conn = _get_connection()
    try:
        conn.execute(
            """INSERT INTO analyses (id, created_at, candidate_name, role_title, request_summary, response_json)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                analysis_id,
                now,
                candidate_name,
                role_title,
                f"{candidate_name} → {role_title}",
                json.dumps(response_data),
            ),
        )
        conn.commit()
    finally:
        conn.close()

    return analysis_id


def get_analysis(analysis_id: str) -> Optional[Dict[str, Any]]:
    """
    Retrieve a single analysis by ID.

    Returns:
        The full analysis response dict, or None if not found.
    """
    conn = _get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM analyses WHERE id = ?", (analysis_id,)
        ).fetchone()
        if row is None:
            return None
        result = dict(row)
        result["response"] = json.loads(result.pop("response_json"))
        return result
    finally:
        conn.close()


def list_analyses(limit: int = 20) -> List[Dict[str, Any]]:
    """
    List recent analyses (metadata only, not full response).

    Returns:
        List of analysis summaries with id, created_at, candidate_name, role_title.
    """
    conn = _get_connection()
    try:
        rows = conn.execute(
            """SELECT id, created_at, candidate_name, role_title, request_summary
               FROM analyses ORDER BY created_at DESC LIMIT ?""",
            (limit,),
        ).fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()
