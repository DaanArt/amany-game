"""Catalog of collectible figures found in treasure chests."""

from dataclasses import dataclass
from typing import Literal

Rarity = Literal["gewoon", "zeldzaam", "episch", "legendarisch"]
RARITIES: tuple[Rarity, ...] = ("gewoon", "zeldzaam", "episch", "legendarisch")


@dataclass(frozen=True)
class Figure:
    id: str
    name: str
    rarity: Rarity
    description: str
    emoji: str
    image: str | None = None


FIGURES: tuple[Figure, ...] = (
    Figure("pip", "Pip de Egel", "gewoon", "Een egeltje met een piepklein rugzakje", "🦔"),
    Figure("lotje", "Lotje Lieveheersbeestje", "gewoon", "Een lieveheersbeestje met een stippenparaplu", "🐞"),
    Figure("yusuf", "Yusuf de Bakkerbeer", "gewoon", "Een beer met een schort en een stapel warme msemen", "🐻"),
    Figure("zina", "Zina de Woestijnvos", "gewoon", "Een woestijnvosje met enorme oren en een streepjessjaal", "🦊"),
    Figure("mo", "Mo de Muis", "gewoon", "Een muis met een vingerhoedje als hoed", "🐭"),
    Figure("kiki", "Kiki de Kikker", "gewoon", "Een kikker met een kroon die veel te groot is", "🐸"),
    Figure("olli", "Olli de Uil", "gewoon", "Een uil met ronde brilletjes en een zakhorloge", "🦉"),
    Figure("samira", "Samira de Schildpad", "gewoon", "Een schildpad met een bloementuin op haar schild", "🐢"),
    Figure("bo", "Bo de Bij", "gewoon", "Een bij die een honingpot draagt", "🐝"),
    Figure("karim", "Karim de Kameel", "gewoon", "Een vrolijke kameel met een kleurrijk geweven zadel", "🐫"),
    Figure("yasmina", "Prinses Yasmina", "zeldzaam", "Een prinses in een jurk van jasmijnbloemen", "👸"),
    Figure("klaas", "Ridder Klaas", "zeldzaam", "Een kleine ridder met een houten zwaard en een grote helm", "🛡️"),
    Figure("nour", "Zeemeermin Nour", "zeldzaam", "Een zeemeermin met een schelpenketting die licht geeft", "🧜‍♀️"),
    Figure("tijmen", "Tovenaar Tijmen", "zeldzaam", "Een tovenaar met een hoed vol klokjes", "🧙"),
    Figure("pompoen", "Pompoen het Draakje", "zeldzaam", "Een klein oranje babydraakje", "🐉"),
    Figure("luna", "Luna de Eenhoorn", "zeldzaam", "Een eenhoorn met regenboogmanen", "🦄"),
    Figure("koen", "Kapitein Koen", "zeldzaam", "Een piratenpapegaai met een ooglapje", "🦜"),
    Figure("sneeuwvlok", "Koningin Sneeuwvlok", "episch", "Een ijskoningin met een sneeuwvlokstaf", "❄️"),
    Figure(
        "layla",
        "Feeënkoningin Layla",
        "episch",
        "Een nachtfeeënkoningin met maanlichtvleugels en een lantaarn",
        "🧚",
    ),
    Figure("zilvervleugel", "Zilvervleugel", "episch", "Een pegasus met zilveren vleugels", "🪽"),
    Figure("tiktak", "Juffrouw Tik-Tak", "episch", "Een opwindpop met een sleutel in haar rug", "🕰️"),
    Figure("tijdfee", "De Tijdfee", "legendarisch", "De fee die over alle klokken van de wereld waakt", "⏳"),
    Figure("goudvuur", "Goudvuur", "legendarisch", "Een gouden draak", "🐲"),
    Figure("amira", "Sterrenprinses Amira", "legendarisch", "Een prinses gemaakt van sterrenlicht", "🌟"),
)

FIGURES_BY_ID: dict[str, Figure] = {f.id: f for f in FIGURES}
