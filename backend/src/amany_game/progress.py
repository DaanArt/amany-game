"""Player progress: levels, figure collection and coins.

Mutations are idempotent per request id, so a double tap or a network retry
never grants a second chest.
"""

import json
import random
import sqlite3
from typing import Any

from amany_game.chests import (
    DUPLICATE_COINS,
    GOLDEN_CHEST_PRICE,
    GOLDEN_ODDS,
    odds_for,
    roll_figure,
    stars_for,
)
from amany_game.figures import FIGURES, Figure
from amany_game.levels import LEVELS, LEVELS_BY_ID, is_unlocked

State = dict[str, Any]
ChestResult = dict[str, Any]


class LevelNotFound(Exception):
    pass


class LevelLocked(Exception):
    pass


class InvalidResult(Exception):
    pass


class NotEnoughCoins(Exception):
    pass


def _completed(conn: sqlite3.Connection) -> set[str]:
    return {row["level_id"] for row in conn.execute("SELECT level_id FROM level_progress")}


def _coins(conn: sqlite3.Connection) -> int:
    return conn.execute("SELECT coins FROM wallet WHERE id = 1").fetchone()["coins"]


def get_state(conn: sqlite3.Connection) -> State:
    best = {row["level_id"]: row["best_stars"] for row in conn.execute("SELECT * FROM level_progress")}
    owned = {row["figure_id"]: row["count"] for row in conn.execute("SELECT * FROM figures_owned")}
    completed = set(best)
    return {
        "coins": _coins(conn),
        "levels": [
            {
                "id": lv.id,
                "track": lv.track,
                "index": lv.index,
                "title": lv.title,
                "time_budget_seconds": lv.time_budget_seconds,
                "unlocked": is_unlocked(lv.id, completed),
                "best_stars": best.get(lv.id),
            }
            for lv in LEVELS
        ],
        "figures": [
            {
                "id": f.id,
                "name": f.name,
                "rarity": f.rarity,
                "description": f.description,
                "emoji": f.emoji,
                "image": f.image,
                "count": owned.get(f.id, 0),
            }
            for f in FIGURES
        ],
    }


def _previous_response(conn: sqlite3.Connection, request_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT response_json FROM processed_requests WHERE request_id = ?", (request_id,)
    ).fetchone()
    return json.loads(row["response_json"]) if row else None


def _remember_response(conn: sqlite3.Connection, request_id: str, response: dict[str, Any]) -> None:
    conn.execute(
        "INSERT INTO processed_requests (request_id, response_json) VALUES (?, ?)",
        (request_id, json.dumps(response)),
    )


def _grant(conn: sqlite3.Connection, figure: Figure) -> ChestResult:
    row = conn.execute("SELECT count FROM figures_owned WHERE figure_id = ?", (figure.id,)).fetchone()
    duplicate = row is not None
    coins_gained = DUPLICATE_COINS[figure.rarity] if duplicate else 0
    conn.execute(
        "INSERT INTO figures_owned (figure_id, count) VALUES (?, 1) "
        "ON CONFLICT (figure_id) DO UPDATE SET count = count + 1",
        (figure.id,),
    )
    conn.execute("UPDATE wallet SET coins = coins + ? WHERE id = 1", (coins_gained,))
    return {
        "figure_id": figure.id,
        "rarity": figure.rarity,
        "duplicate": duplicate,
        "coins_gained": coins_gained,
    }


def complete_level(
    conn: sqlite3.Connection, level_id: str, run_id: str, seconds_left: float, rng: random.Random
) -> dict[str, Any]:
    level = LEVELS_BY_ID.get(level_id)
    if level is None:
        raise LevelNotFound(level_id)
    request_id = f"level:{run_id}"
    with conn:
        previous = _previous_response(conn, request_id)
        if previous is not None:
            return {**previous, "state": get_state(conn)}
        if not is_unlocked(level_id, _completed(conn)):
            raise LevelLocked(level_id)
        if not 0 <= seconds_left <= level.time_budget_seconds:
            raise InvalidResult(f"seconds_left {seconds_left} outside 0..{level.time_budget_seconds}")
        stars = stars_for(seconds_left, level.time_budget_seconds)
        conn.execute(
            "INSERT INTO level_progress (level_id, best_stars) VALUES (?, ?) "
            "ON CONFLICT (level_id) DO UPDATE SET best_stars = MAX(best_stars, excluded.best_stars)",
            (level_id, stars),
        )
        chest = _grant(conn, roll_figure(odds_for(level.odds_tier, stars), rng))
        response = {"stars": stars, "chest": chest}
        _remember_response(conn, request_id, response)
    return {**response, "state": get_state(conn)}


def buy_golden_chest(conn: sqlite3.Connection, request_id: str, rng: random.Random) -> dict[str, Any]:
    key = f"golden:{request_id}"
    with conn:
        previous = _previous_response(conn, key)
        if previous is not None:
            return {**previous, "state": get_state(conn)}
        if _coins(conn) < GOLDEN_CHEST_PRICE:
            raise NotEnoughCoins()
        conn.execute("UPDATE wallet SET coins = coins - ? WHERE id = 1", (GOLDEN_CHEST_PRICE,))
        response = {"chest": _grant(conn, roll_figure(GOLDEN_ODDS, rng))}
        _remember_response(conn, key, response)
    return {**response, "state": get_state(conn)}
