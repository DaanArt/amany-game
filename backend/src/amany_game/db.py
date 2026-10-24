"""SQLite connection and schema."""

import sqlite3
from pathlib import Path

_SCHEMA = """
CREATE TABLE IF NOT EXISTS level_progress (
    level_id TEXT PRIMARY KEY,
    best_stars INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS figures_owned (
    figure_id TEXT PRIMARY KEY,
    count INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS wallet (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    coins INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS processed_requests (
    request_id TEXT PRIMARY KEY,
    response_json TEXT NOT NULL
);
INSERT OR IGNORE INTO wallet (id, coins) VALUES (1, 0);
"""


def connect(path: Path | str) -> sqlite3.Connection:
    if str(path) != ":memory:":
        Path(path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    with conn:
        conn.executescript(_SCHEMA)
    return conn
