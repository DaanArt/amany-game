"""Treasure chest odds, figure rolls and level stars."""

import random

from amany_game.figures import FIGURES, RARITIES, Figure, Rarity
from amany_game.levels import OddsTier

BASE_ODDS: dict[OddsTier, dict[Rarity, float]] = {
    "1-2": {"gewoon": 75, "zeldzaam": 22, "episch": 3, "legendarisch": 0},
    "3": {"gewoon": 60, "zeldzaam": 30, "episch": 9, "legendarisch": 1},
    "4": {"gewoon": 45, "zeldzaam": 35, "episch": 16, "legendarisch": 4},
    "5": {"gewoon": 30, "zeldzaam": 38, "episch": 24, "legendarisch": 8},
}

GOLDEN_ODDS: dict[Rarity, float] = {"gewoon": 0, "zeldzaam": 70, "episch": 22, "legendarisch": 8}
GOLDEN_CHEST_PRICE = 15

DUPLICATE_COINS: dict[Rarity, int] = {"gewoon": 1, "zeldzaam": 3, "episch": 8, "legendarisch": 20}

# Percentage points moved from "gewoon" to the higher tiers per star above one.
_SHIFT_PER_EXTRA_STAR = 5


def odds_for(tier: OddsTier, stars: int) -> dict[Rarity, float]:
    base = BASE_ODDS[tier]
    shift = _SHIFT_PER_EXTRA_STAR * (stars - 1)
    if shift <= 0:
        return dict(base)
    higher_total = sum(w for r, w in base.items() if r != "gewoon")
    odds = {r: w + shift * w / higher_total for r, w in base.items()}
    odds["gewoon"] = base["gewoon"] - shift
    return odds


def roll_figure(odds: dict[Rarity, float], rng: random.Random) -> Figure:
    rarity = rng.choices(RARITIES, weights=[odds[r] for r in RARITIES])[0]
    return rng.choice([f for f in FIGURES if f.rarity == rarity])


def stars_for(seconds_left: float, budget: int) -> int:
    fraction = seconds_left / budget
    if fraction >= 0.5:
        return 3
    if fraction >= 0.25:
        return 2
    return 1
