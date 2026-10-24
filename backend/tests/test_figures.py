from collections import Counter

from amany_game.figures import FIGURES, FIGURES_BY_ID


def test_figure_counts_per_rarity():
    assert Counter(f.rarity for f in FIGURES) == {
        "gewoon": 10,
        "zeldzaam": 7,
        "episch": 4,
        "legendarisch": 3,
    }


def test_figure_ids_unique_and_indexed():
    assert len(FIGURES_BY_ID) == len(FIGURES) == 24


def test_arabic_names_present():
    names = {f.name for f in FIGURES}
    assert {
        "Yusuf de Bakkerbeer",
        "Zina de Woestijnvos",
        "Samira de Schildpad",
        "Karim de Kameel",
        "Prinses Yasmina",
        "Zeemeermin Nour",
        "Feeënkoningin Layla",
        "Sterrenprinses Amira",
    } <= names
