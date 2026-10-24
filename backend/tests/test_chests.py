import random
from collections import Counter

import pytest

from amany_game.chests import BASE_ODDS, GOLDEN_ODDS, odds_for, roll_figure, stars_for


def test_base_odds_match_spec():
    assert BASE_ODDS["1-2"] == {"gewoon": 75, "zeldzaam": 22, "episch": 3, "legendarisch": 0}
    assert BASE_ODDS["3"] == {"gewoon": 60, "zeldzaam": 30, "episch": 9, "legendarisch": 1}
    assert BASE_ODDS["4"] == {"gewoon": 45, "zeldzaam": 35, "episch": 16, "legendarisch": 4}
    assert BASE_ODDS["5"] == {"gewoon": 30, "zeldzaam": 38, "episch": 24, "legendarisch": 8}


def test_one_star_is_base():
    assert odds_for("3", 1) == BASE_ODDS["3"]


def test_three_stars_shift_ten_points_proportionally():
    o = odds_for("1-2", 3)
    assert o["gewoon"] == pytest.approx(65)
    assert o["zeldzaam"] == pytest.approx(22 + 10 * 22 / 25)
    assert o["episch"] == pytest.approx(3 + 10 * 3 / 25)
    assert o["legendarisch"] == 0
    assert sum(o.values()) == pytest.approx(100)


def test_roll_respects_zero_weight_and_distribution():
    rng = random.Random(42)
    rolls = Counter(roll_figure(BASE_ODDS["1-2"], rng).rarity for _ in range(20_000))
    assert rolls["legendarisch"] == 0
    assert rolls["gewoon"] / 20_000 == pytest.approx(0.75, abs=0.02)


def test_golden_never_gives_gewoon():
    rng = random.Random(1)
    assert all(roll_figure(GOLDEN_ODDS, rng).rarity != "gewoon" for _ in range(2_000))


@pytest.mark.parametrize("left,stars", [(60, 3), (59.9, 2), (30, 2), (29.9, 1), (0, 1)])
def test_stars_for(left, stars):
    assert stars_for(left, 120) == stars
