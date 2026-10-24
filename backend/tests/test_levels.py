from amany_game.levels import LEVELS, is_unlocked


def test_thirteen_levels():
    assert [lv.id for lv in LEVELS] == [
        *(f"time.analog.{i}" for i in range(1, 6)),
        *(f"time.digital.{i}" for i in range(1, 6)),
        *(f"time.mix.{i}" for i in range(1, 4)),
    ]


def test_odds_tiers():
    tiers = {lv.id: lv.odds_tier for lv in LEVELS}
    assert tiers["time.analog.1"] == tiers["time.digital.2"] == "1-2"
    assert tiers["time.analog.3"] == tiers["time.mix.1"] == "3"
    assert tiers["time.digital.4"] == tiers["time.mix.2"] == "4"
    assert tiers["time.analog.5"] == tiers["time.mix.3"] == "5"


def test_unlock_rules():
    assert is_unlocked("time.analog.1", set())
    assert is_unlocked("time.digital.1", set())
    assert not is_unlocked("time.analog.2", set())
    assert is_unlocked("time.analog.2", {"time.analog.1"})
    assert not is_unlocked("time.mix.1", {"time.analog.3", "time.analog.2", "time.analog.1"})
    assert is_unlocked("time.mix.1", {"time.analog.3", "time.digital.3"})
    assert is_unlocked("time.mix.2", {"time.mix.1"})
