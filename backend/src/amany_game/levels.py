"""Catalog of levels in the time game and their unlock rules."""

from dataclasses import dataclass
from typing import Literal

Track = Literal["analog", "digital", "mix"]
OddsTier = Literal["1-2", "3", "4", "5"]


@dataclass(frozen=True)
class Level:
    id: str
    track: Track
    index: int
    title: str
    time_budget_seconds: int
    odds_tier: OddsTier


LEVELS: tuple[Level, ...] = (
    Level("time.analog.1", "analog", 1, "Hele uren", 120, "1-2"),
    Level("time.analog.2", "analog", 2, "Halve uren", 120, "1-2"),
    Level("time.analog.3", "analog", 3, "Kwartieren", 110, "3"),
    Level("time.analog.4", "analog", 4, "Vijf minuten", 100, "4"),
    Level("time.analog.5", "analog", 5, "Elke minuut", 100, "5"),
    Level("time.digital.1", "digital", 1, "Uren tot 12", 120, "1-2"),
    Level("time.digital.2", "digital", 2, "Uren na 12", 120, "1-2"),
    Level("time.digital.3", "digital", 3, "Half en kwart", 110, "3"),
    Level("time.digital.4", "digital", 4, "Vijf minuten", 100, "4"),
    Level("time.digital.5", "digital", 5, "Elke minuut", 100, "5"),
    Level("time.mix.1", "mix", 1, "Klok bij klok", 110, "3"),
    Level("time.mix.2", "mix", 2, "Zet de klok", 120, "4"),
    Level("time.mix.3", "mix", 3, "Hoe laat is dat?", 100, "5"),
)

LEVELS_BY_ID: dict[str, Level] = {lv.id: lv for lv in LEVELS}

# The mixed track builds on the quarter-hour levels of both other tracks.
_MIX_PREREQUISITES = frozenset({"time.analog.3", "time.digital.3"})


def is_unlocked(level_id: str, completed: set[str]) -> bool:
    level = LEVELS_BY_ID[level_id]
    if level.index > 1:
        return f"time.{level.track}.{level.index - 1}" in completed
    if level.track == "mix":
        return _MIX_PREREQUISITES <= completed
    return True
