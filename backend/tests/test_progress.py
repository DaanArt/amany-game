import random

import pytest

from amany_game.chests import DUPLICATE_COINS
from amany_game.db import connect
from amany_game.progress import (
    InvalidResult,
    LevelLocked,
    LevelNotFound,
    NotEnoughCoins,
    buy_golden_chest,
    complete_level,
    get_state,
)


@pytest.fixture
def conn():
    return connect(":memory:")


def _owned_total(state):
    return sum(f["count"] for f in state["figures"])


def test_fresh_state(conn):
    s = get_state(conn)
    assert s["coins"] == 0
    assert {lv["id"] for lv in s["levels"] if lv["unlocked"]} == {"time.analog.1", "time.digital.1"}
    assert all(f["count"] == 0 for f in s["figures"])
    assert len(s["figures"]) == 24


def test_complete_unlocks_next_and_grants_figure(conn):
    r = complete_level(conn, "time.analog.1", "run-1", 80, random.Random(0))
    assert r["stars"] == 3
    levels = {lv["id"]: lv for lv in r["state"]["levels"]}
    assert levels["time.analog.1"]["best_stars"] == 3
    assert levels["time.analog.2"]["unlocked"]
    assert _owned_total(r["state"]) == 1


def test_best_stars_kept(conn):
    complete_level(conn, "time.analog.1", "a", 80, random.Random(0))
    r = complete_level(conn, "time.analog.1", "b", 1, random.Random(0))
    assert r["stars"] == 1
    level = next(lv for lv in r["state"]["levels"] if lv["id"] == "time.analog.1")
    assert level["best_stars"] == 3


def test_same_run_id_returns_same_chest_once(conn):
    a = complete_level(conn, "time.analog.1", "dup", 80, random.Random(1))
    b = complete_level(conn, "time.analog.1", "dup", 80, random.Random(2))
    assert a["chest"] == b["chest"]
    assert a["stars"] == b["stars"]
    assert _owned_total(b["state"]) == 1


def test_duplicate_gives_coins(conn):
    rng = random.Random(7)
    chests = [complete_level(conn, "time.analog.1", f"run-{i}", 80, rng)["chest"] for i in range(40)]
    assert any(c["duplicate"] for c in chests)
    assert all(c["coins_gained"] == (DUPLICATE_COINS[c["rarity"]] if c["duplicate"] else 0) for c in chests)
    expected = sum(DUPLICATE_COINS[c["rarity"]] for c in chests if c["duplicate"])
    assert get_state(conn)["coins"] == expected
    assert _owned_total(get_state(conn)) == 40


def test_locked_unknown_invalid(conn):
    with pytest.raises(LevelLocked):
        complete_level(conn, "time.analog.2", "x", 10, random.Random())
    with pytest.raises(LevelNotFound):
        complete_level(conn, "nope", "y", 10, random.Random())
    with pytest.raises(InvalidResult):
        complete_level(conn, "time.analog.1", "z", 500, random.Random())
    with pytest.raises(InvalidResult):
        complete_level(conn, "time.analog.1", "w", -1, random.Random())


def test_golden_chest(conn):
    with pytest.raises(NotEnoughCoins):
        buy_golden_chest(conn, "g0", random.Random())
    conn.execute("UPDATE wallet SET coins = 20")
    r = buy_golden_chest(conn, "g1", random.Random(3))
    assert r["chest"]["rarity"] != "gewoon"
    assert r["state"]["coins"] == 5 + r["chest"]["coins_gained"]
    again = buy_golden_chest(conn, "g1", random.Random(4))
    assert again["chest"] == r["chest"]
    assert again["state"]["coins"] == r["state"]["coins"]
