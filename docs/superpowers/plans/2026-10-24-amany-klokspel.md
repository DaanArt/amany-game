# Amany's Schatkist — Klokspel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Dutch, tablet-first telling-time game for Amany. It has levels, a timer, mistake penalties, treasure chests, and a figure album, served by a FastAPI + SQLite backend.

**Architecture:** There are two halves. The backend (`backend/`, uv-managed FastAPI + stdlib `sqlite3`) owns the level and figure catalogs, unlock rules, stars, the chest roll, coins, and the PIN session. The frontend (`frontend/`, Vite + React + TypeScript) owns question generation, Dutch time phrasing, the level-run state machine, clocks, and all screens. In production, FastAPI also serves the built frontend, so a single port can be tunnelled.

**Tech Stack:** Python 3.12, uv, FastAPI, uvicorn, pytest, httpx · Node 20+, Vite, React 18, TypeScript, Vitest, @testing-library/react, jsdom, roughjs, framer-motion, @fontsource/patrick-hand.

**Spec:** `docs/superpowers/specs/2026-10-24-amany-klokspel-design.md`

## Global Constraints

- All player-visible text is Dutch. Code, identifiers, comments and docs are English.
- Digital times are always 24-hour `HH:MM` with a leading zero (`03:00`, `15:30`).
- 10 questions per level. A wrong answer costs **5 seconds**. The **5th wrong tap** fails the level. Time running out fails the level.
- Stars on pass: ★★★ if `seconds_left ≥ 50%` of budget, ★★ if `≥ 25%`, ★ otherwise.
- Chest odds (%), given as gewoon / zeldzaam / episch / legendarisch:
  - L1–2: 75/22/3/0
  - L3: 60/30/9/1
  - L4: 45/35/16/4
  - L5 and combined top: 30/38/24/8
- Each star above one shifts 5 pp from gewoon to the higher tiers, spread in proportion to their base weights.
- Duplicate coins: gewoon 1, zeldzaam 3, episch 8, legendarisch 20. The Gouden kist costs **15 munten** and guarantees zeldzaam or better.
- Input is tap and drag only, with no text typing except the PIN numpad. Touch targets are ≥ 64px. A mute toggle is always visible.
- All figures are original (see Task 1). There are no real Disney or other franchise characters.
- Style: cream or pastel background, sketchy hand-drawn outlines, Patrick Hand font, never harsh sounds or game-over language.

## Review Focus

1. **The tablet sleeps or the tab is backgrounded mid-level.** The timer must pause while the page is hidden and resume on return. *Test: Task 7 `pause stops ticks`; hook wiring in Task 10.*
2. **Double-tapping an answer, or tapping during the "Goed zo!" feedback.** It must not skip a question or charge two penalties. *Test: Task 7 `answers are ignored during feedback`.*
3. **Double-tapping "Open je schatkist" or a network retry of level completion.** This must yield exactly one chest. *Test: Task 3 `same run_id returns same chest once`; Task 4 API test.*
4. **Dragging the minute hand backwards past 12.** The hour must go down by one, not jump forward. *Test: Task 8 `dragging minute hand back past 12 decrements hour`.*
5. **The session expires, or the server restarts with the same secret.** The tablet must stay logged in. If a 401 does happen, the app must return to the PIN screen instead of breaking. *Test: Task 4 `cookie survives app restart`; Task 9 `401 raises UnauthorizedError`.*

---

## File Structure

```
backend/
  pyproject.toml                    (uv)
  src/amany_game/
    figures.py      figure catalog (24 figures, rarity, Dutch copy)
    levels.py       level catalog, budgets, odds tiers, unlock rules
    chests.py       odds, star shift, roll, coin values, stars_for
    db.py           sqlite connection + schema
    progress.py     state read, level completion, golden chest (idempotent)
    auth.py         PIN check, session cookie, login lockout
    config.py       Settings from env
    main.py         FastAPI app factory, routes, static frontend
  tests/            test_figures.py test_levels.py test_chests.py test_progress.py test_api.py
frontend/
  src/
    lib/rng.ts          seeded RNG
    lib/api.ts          typed API client
    lib/sound.ts        Web Audio sound effects + mute
    time/dutchTime.ts   Dutch spoken time + digital formatting
    time/situations.ts  combined level 3 sentence templates
    time/questions.ts   per-level question generators + distractors
    time/clockGeometry.ts  hand angles + geared drag math
    game/levelRun.ts    pure run state machine
    game/useLevelRun.ts hook: timer, visibility pause
    components/         AnalogClock, DigitalClock, SettableClock, SketchButton, MuteButton, FigureCard
    screens/            PinScreen, HubScreen, LevelMapScreen, PlayScreen, ResultScreen, ChestScreen, AlbumScreen
    App.tsx main.tsx theme.css
README.md
.gitignore
```

---

### Task 1: Backend scaffold, figure catalog, level catalog

**Files:**
- Create: `.gitignore`, `backend/` (via uv), `backend/src/amany_game/figures.py`, `backend/src/amany_game/levels.py`
- Test: `backend/tests/test_figures.py`, `backend/tests/test_levels.py`

**Interfaces:**
- Produces:
  - `Rarity = Literal["gewoon", "zeldzaam", "episch", "legendarisch"]`
  - `RARITIES: tuple[Rarity, ...]` (in that order)
  - `@dataclass(frozen=True) Figure(id: str, name: str, rarity: Rarity, description: str, emoji: str, image: str | None = None)`
  - `FIGURES: tuple[Figure, ...]`, `FIGURES_BY_ID: dict[str, Figure]`
  - `Track = Literal["analog", "digital", "mix"]`, `OddsTier = Literal["1-2", "3", "4", "5"]`
  - `@dataclass(frozen=True) Level(id: str, track: Track, index: int, title: str, time_budget_seconds: int, odds_tier: OddsTier)`
  - `LEVELS: tuple[Level, ...]`, `LEVELS_BY_ID: dict[str, Level]`
  - `is_unlocked(level_id: str, completed: set[str]) -> bool`

- [ ] **Step 1: Scaffold**

```bash
uv init --package --name amany-game --python 3.12 backend
cd backend && uv add fastapi "uvicorn[standard]" && uv add --dev pytest httpx
```

Root `.gitignore`: `.venv/`, `__pycache__/`, `node_modules/`, `frontend/dist/`, `backend/data/`, `.env`.

- [ ] **Step 2: Write the failing tests**

```python
# test_figures.py
from collections import Counter
from amany_game.figures import FIGURES, FIGURES_BY_ID

def test_figure_counts_per_rarity():
    assert Counter(f.rarity for f in FIGURES) == {"gewoon": 10, "zeldzaam": 7, "episch": 4, "legendarisch": 3}

def test_figure_ids_unique_and_indexed():
    assert len(FIGURES_BY_ID) == len(FIGURES) == 24

def test_arabic_names_present():
    names = {f.name for f in FIGURES}
    assert {"Yusuf de Bakkerbeer", "Zina de Woestijnvos", "Samira de Schildpad", "Karim de Kameel",
            "Prinses Yasmina", "Zeemeermin Nour", "Feeënkoningin Layla", "Sterrenprinses Amira"} <= names

# test_levels.py
from amany_game.levels import LEVELS, LEVELS_BY_ID, is_unlocked

def test_thirteen_levels():
    assert [l.id for l in LEVELS] == [*(f"time.analog.{i}" for i in range(1, 6)),
                                      *(f"time.digital.{i}" for i in range(1, 6)),
                                      *(f"time.mix.{i}" for i in range(1, 4))]

def test_odds_tiers():
    tiers = {l.id: l.odds_tier for l in LEVELS}
    assert tiers["time.analog.1"] == tiers["time.digital.2"] == "1-2"
    assert tiers["time.analog.3"] == tiers["time.mix.1"] == "3"
    assert tiers["time.digital.4"] == tiers["time.mix.2"] == "4"
    assert tiers["time.analog.5"] == tiers["time.mix.3"] == "5"

def test_unlock_rules():
    assert is_unlocked("time.analog.1", set()) and is_unlocked("time.digital.1", set())
    assert not is_unlocked("time.analog.2", set())
    assert is_unlocked("time.analog.2", {"time.analog.1"})
    assert not is_unlocked("time.mix.1", {"time.analog.3", "time.analog.2", "time.analog.1"})
    assert is_unlocked("time.mix.1", {"time.analog.3", "time.digital.3"})
    assert is_unlocked("time.mix.2", {"time.mix.1"})
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `cd backend && uv run pytest -q`
Expected: FAIL (ImportError)

- [ ] **Step 4: Implement `figures.py`**

Fields are `(id, name, rarity, emoji, Dutch description)`. `image` stays `None` for now, and the frontend renders the emoji as placeholder art.

| id | name | rarity | emoji | description |
|---|---|---|---|---|
| pip | Pip de Egel | gewoon | 🦔 | Een egeltje met een piepklein rugzakje |
| lotje | Lotje Lieveheersbeestje | gewoon | 🐞 | Een lieveheersbeestje met een stippenparaplu |
| yusuf | Yusuf de Bakkerbeer | gewoon | 🐻 | Een beer met een schort en een stapel warme msemen |
| zina | Zina de Woestijnvos | gewoon | 🦊 | Een woestijnvosje met enorme oren en een streepjessjaal |
| mo | Mo de Muis | gewoon | 🐭 | Een muis met een vingerhoedje als hoed |
| kiki | Kiki de Kikker | gewoon | 🐸 | Een kikker met een kroon die veel te groot is |
| olli | Olli de Uil | gewoon | 🦉 | Een uil met ronde brilletjes en een zakhorloge |
| samira | Samira de Schildpad | gewoon | 🐢 | Een schildpad met een bloementuin op haar schild |
| bo | Bo de Bij | gewoon | 🐝 | Een bij die een honingpot draagt |
| karim | Karim de Kameel | gewoon | 🐫 | Een vrolijke kameel met een kleurrijk geweven zadel |
| yasmina | Prinses Yasmina | zeldzaam | 👸 | Een prinses in een jurk van jasmijnbloemen |
| klaas | Ridder Klaas | zeldzaam | 🛡️ | Een kleine ridder met een houten zwaard en een grote helm |
| nour | Zeemeermin Nour | zeldzaam | 🧜‍♀️ | Een zeemeermin met een schelpenketting die licht geeft |
| tijmen | Tovenaar Tijmen | zeldzaam | 🧙 | Een tovenaar met een hoed vol klokjes |
| pompoen | Pompoen het Draakje | zeldzaam | 🐉 | Een klein oranje babydraakje |
| luna | Luna de Eenhoorn | zeldzaam | 🦄 | Een eenhoorn met een regenboogmanen |
| koen | Kapitein Koen | zeldzaam | 🦜 | Een piratenpapegaai met een ooglapje |
| sneeuwvlok | Koningin Sneeuwvlok | episch | ❄️ | Een ijskoningin met een sneeuwvlokstaf |
| layla | Feeënkoningin Layla | episch | 🧚 | Een nachtfeeënkoningin met maanlichtvleugels en een lantaarn |
| zilvervleugel | Zilvervleugel | episch | 🪽 | Een pegasus met zilveren vleugels |
| tiktak | Juffrouw Tik-Tak | episch | 🕰️ | Een opwindpop met een sleutel in haar rug |
| tijdfee | De Tijdfee | legendarisch | ⏳ | De fee die over alle klokken van de wereld waakt |
| goudvuur | Goudvuur | legendarisch | 🐲 | Een gouden draak |
| amira | Sterrenprinses Amira | legendarisch | 🌟 | Een prinses gemaakt van sterrenlicht |

- [ ] **Step 5: Implement `levels.py`**

| id | title | budget (s) | odds tier |
|---|---|---|---|
| time.analog.1 | Hele uren | 120 | 1-2 |
| time.analog.2 | Halve uren | 120 | 1-2 |
| time.analog.3 | Kwartieren | 110 | 3 |
| time.analog.4 | Vijf minuten | 100 | 4 |
| time.analog.5 | Elke minuut | 100 | 5 |
| time.digital.1 | Uren tot 12 | 120 | 1-2 |
| time.digital.2 | Uren na 12 | 120 | 1-2 |
| time.digital.3 | Half en kwart | 110 | 3 |
| time.digital.4 | Vijf minuten | 100 | 4 |
| time.digital.5 | Elke minuut | 100 | 5 |
| time.mix.1 | Klok bij klok | 110 | 3 |
| time.mix.2 | Zet de klok | 120 | 4 |
| time.mix.3 | Hoe laat is dat? | 100 | 5 |

Unlock rules:
- Index 1 of analog and digital is always unlocked.
- Otherwise a level needs the previous index in the same track to be completed.
- `time.mix.1` needs both `time.analog.3` and `time.digital.3`.

- [ ] **Step 6: Run tests** — `uv run pytest -q` → PASS

- [ ] **Step 7: Commit** — `git add .gitignore backend && git commit -m "feat(backend): scaffold with figure and level catalogs"`

---

### Task 2: Chest odds, roll and stars

**Files:**
- Create: `backend/src/amany_game/chests.py`
- Test: `backend/tests/test_chests.py`

**Interfaces:**
- Consumes: `Rarity`, `RARITIES`, `FIGURES`, `Figure`, `OddsTier`
- Produces:
  - `BASE_ODDS: dict[OddsTier, dict[Rarity, float]]`
  - `GOLDEN_ODDS: dict[Rarity, float]` = zeldzaam 70, episch 22, legendarisch 8, gewoon 0
  - `GOLDEN_CHEST_PRICE = 15`
  - `DUPLICATE_COINS: dict[Rarity, int]`
  - `odds_for(tier: OddsTier, stars: int) -> dict[Rarity, float]`
  - `roll_figure(odds: dict[Rarity, float], rng: random.Random) -> Figure` picks a rarity by weight, then a uniform figure of that rarity
  - `stars_for(seconds_left: float, budget: int) -> int`

- [ ] **Step 1: Write the failing tests**

```python
def test_base_odds_match_spec():
    assert BASE_ODDS["1-2"] == {"gewoon": 75, "zeldzaam": 22, "episch": 3, "legendarisch": 0}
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
```

- [ ] **Step 2: Run** `uv run pytest tests/test_chests.py -q` → FAIL
- [ ] **Step 3: Implement `chests.py`** with the signatures above.
- [ ] **Step 4: Run** → PASS
- [ ] **Step 5: Commit** — `feat(backend): chest odds, roll and stars`

---

### Task 3: Persistence and game rules

**Files:**
- Create: `backend/src/amany_game/db.py`, `backend/src/amany_game/progress.py`
- Test: `backend/tests/test_progress.py`

**Interfaces:**
- Consumes: Tasks 1–2
- Produces:
  - `connect(path: Path | str) -> sqlite3.Connection`. Creates the parent dir and schema, sets `row_factory = sqlite3.Row`, and accepts `":memory:"`.
  - `get_state(conn) -> dict`, shaped:
    `{"coins": int, "levels": [{"id","track","index","title","time_budget_seconds","unlocked": bool,"best_stars": int|None}], "figures": [{"id","name","rarity","description","emoji","image","count": int}]}`
  - `complete_level(conn, level_id: str, run_id: str, seconds_left: float, rng: random.Random) -> dict` returns `{"stars": int, "chest": ChestResult, "state": State}`
  - `buy_golden_chest(conn, request_id: str, rng: random.Random) -> dict` returns `{"chest": ChestResult, "state": State}`
  - `ChestResult = {"figure_id": str, "rarity": Rarity, "duplicate": bool, "coins_gained": int}`
  - Exceptions: `LevelNotFound`, `LevelLocked`, `InvalidResult` (seconds_left outside `[0, budget]`), `NotEnoughCoins`

Schema:
- `level_progress(level_id TEXT PRIMARY KEY, best_stars INTEGER NOT NULL)`
- `figures_owned(figure_id TEXT PRIMARY KEY, count INTEGER NOT NULL)`
- `wallet(id INTEGER PRIMARY KEY CHECK (id = 1), coins INTEGER NOT NULL)`, seeded with one row of 0 coins
- `processed_requests(request_id TEXT PRIMARY KEY, response_json TEXT NOT NULL)`

Every mutation runs in one transaction. A replayed `run_id`/`request_id` returns the stored `chest` and `stars` with a fresh `state`, and changes nothing.

- [ ] **Step 1: Write the failing tests**

```python
@pytest.fixture
def conn(): return connect(":memory:")

def test_fresh_state(conn):
    s = get_state(conn)
    assert s["coins"] == 0
    assert {l["id"] for l in s["levels"] if l["unlocked"]} == {"time.analog.1", "time.digital.1"}
    assert all(f["count"] == 0 for f in s["figures"]) and len(s["figures"]) == 24

def test_complete_unlocks_next_and_grants_figure(conn):
    r = complete_level(conn, "time.analog.1", "run-1", 80, random.Random(0))
    assert r["stars"] == 3
    lv = {l["id"]: l for l in r["state"]["levels"]}
    assert lv["time.analog.1"]["best_stars"] == 3 and lv["time.analog.2"]["unlocked"]
    assert sum(f["count"] for f in r["state"]["figures"]) == 1

def test_best_stars_kept(conn):
    complete_level(conn, "time.analog.1", "a", 80, random.Random(0))
    r = complete_level(conn, "time.analog.1", "b", 1, random.Random(0))
    assert r["stars"] == 1
    assert next(l for l in r["state"]["levels"] if l["id"] == "time.analog.1")["best_stars"] == 3

def test_same_run_id_returns_same_chest_once(conn):
    a = complete_level(conn, "time.analog.1", "dup", 80, random.Random(1))
    b = complete_level(conn, "time.analog.1", "dup", 80, random.Random(2))
    assert a["chest"] == b["chest"]
    assert sum(f["count"] for f in b["state"]["figures"]) == 1

def test_duplicate_gives_coins(conn):
    # Roll many chests on level 1; any figure seen twice must add DUPLICATE_COINS[rarity]
    ...  # assert coins == sum(DUPLICATE_COINS[c["rarity"]] for c in chests if c["duplicate"])

def test_locked_unknown_invalid(conn):
    with pytest.raises(LevelLocked): complete_level(conn, "time.analog.2", "x", 10, random.Random())
    with pytest.raises(LevelNotFound): complete_level(conn, "nope", "y", 10, random.Random())
    with pytest.raises(InvalidResult): complete_level(conn, "time.analog.1", "z", 500, random.Random())

def test_golden_chest(conn):
    with pytest.raises(NotEnoughCoins): buy_golden_chest(conn, "g0", random.Random())
    conn.execute("UPDATE wallet SET coins = 20")
    r = buy_golden_chest(conn, "g1", random.Random(3))
    assert r["chest"]["rarity"] != "gewoon"
    assert r["state"]["coins"] == 5 + r["chest"]["coins_gained"]
    assert buy_golden_chest(conn, "g1", random.Random(4))["state"]["coins"] == r["state"]["coins"]
```

Fill in `test_duplicate_gives_coins` by looping 40 completions of `time.analog.1` with distinct run ids, then asserting the sum.

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implement `db.py` and `progress.py`**
- [ ] **Step 4: Run** `uv run pytest -q` → PASS
- [ ] **Step 5: Commit** — `feat(backend): sqlite progress, chests, coins with idempotent requests`

---

### Task 4: HTTP API, PIN session, static frontend

**Files:**
- Create: `backend/src/amany_game/config.py`, `backend/src/amany_game/auth.py`, `backend/src/amany_game/main.py`
- Test: `backend/tests/test_api.py`

**Interfaces:**
- Consumes: Task 3 functions and exceptions
- Produces:
  - `@dataclass Settings(pin: str, secret: str, db_path: Path, cookie_secure: bool, frontend_dist: Path)`
  - `load_settings() -> Settings` reads `AMANY_PIN` (required), `AMANY_SECRET` (required), `AMANY_DB_PATH` (default `backend/data/amany.db` resolved from the repo root), `AMANY_COOKIE_SECURE` (default `false`), and `AMANY_FRONTEND_DIST` (default `<repo>/frontend/dist`)
  - `create_app(settings: Settings, rng: random.Random | None = None) -> FastAPI`
  - `app_from_env() -> FastAPI`, the uvicorn factory
  - Cookie `amany_session` = `hmac.new(secret, b"amany-session", sha256).hexdigest()`, httponly, samesite=lax, max-age 1 year, `secure` from settings
  - Login lockout: 10 wrong PINs within 10 minutes → 429 for 10 minutes (in-memory)
- Routes (JSON in snake_case):
  - `POST /api/login {pin}` → 204 + cookie | 401 | 429
  - `GET /api/state` → State
  - `POST /api/levels/{level_id}/complete {run_id, seconds_left}` → 200 | 404 | 409 locked | 422 invalid
  - `POST /api/chests/golden {request_id}` → 200 | 402 not enough coins
  - Every route except login returns 401 without a valid cookie
  - If `frontend_dist` exists, mount it at `/` with `StaticFiles(html=True)`, after the API routes

- [ ] **Step 1: Write the failing tests** (with `fastapi.testclient.TestClient`, `tmp_path` db, pin `"2468"`)

```python
def test_requires_login(client): assert client.get("/api/state").status_code == 401
def test_wrong_pin(client): assert client.post("/api/login", json={"pin": "0000"}).status_code == 401
def test_login_then_state(client):
    assert client.post("/api/login", json={"pin": "2468"}).status_code == 204
    assert client.get("/api/state").json()["coins"] == 0
def test_cookie_survives_app_restart(settings):
    c1 = TestClient(create_app(settings)); c1.post("/api/login", json={"pin": "2468"})
    c2 = TestClient(create_app(settings)); c2.cookies = c1.cookies
    assert c2.get("/api/state").status_code == 200
def test_complete_flow_and_idempotency(authed):
    body = {"run_id": "r1", "seconds_left": 70}
    a = authed.post("/api/levels/time.analog.1/complete", json=body).json()
    b = authed.post("/api/levels/time.analog.1/complete", json=body).json()
    assert a["chest"] == b["chest"]
def test_error_codes(authed):
    assert authed.post("/api/levels/time.analog.2/complete", json={"run_id": "x", "seconds_left": 5}).status_code == 409
    assert authed.post("/api/levels/bogus/complete", json={"run_id": "y", "seconds_left": 5}).status_code == 404
    assert authed.post("/api/levels/time.analog.1/complete", json={"run_id": "z", "seconds_left": -1}).status_code == 422
    assert authed.post("/api/chests/golden", json={"request_id": "g"}).status_code == 402
def test_lockout(client):
    for _ in range(10): client.post("/api/login", json={"pin": "0000"})
    assert client.post("/api/login", json={"pin": "2468"}).status_code == 429
```

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implement** `config.py`, `auth.py`, `main.py`. One sqlite connection per request via a dependency, using `check_same_thread=False`.
- [ ] **Step 4: Run** `uv run pytest -q` → PASS
- [ ] **Step 5: Smoke** — `AMANY_PIN=2468 AMANY_SECRET=dev uv run uvicorn --factory amany_game.main:app_from_env --port 8000`, then `curl -i localhost:8000/api/state` → 401
- [ ] **Step 6: Commit** — `feat(backend): API with PIN session and static serving`

---

### Task 5: Frontend scaffold and Dutch time phrasing

**Files:**
- Create: `frontend/` (Vite react-ts), `frontend/src/lib/rng.ts`, `frontend/src/time/dutchTime.ts`
- Test: `frontend/src/time/dutchTime.test.ts`

**Interfaces:**
- Produces:
  - `type Rng = () => number`; `mulberry32(seed: number): Rng`; `pick<T>(rng: Rng, xs: readonly T[]): T`; `shuffle<T>(rng: Rng, xs: readonly T[]): T[]`
  - `type Time = { hour: number; minute: number }` (hour 0–23)
  - `type DayPart = "'s nachts" | "'s ochtends" | "'s middags" | "'s avonds"`
  - `dayPart(hour: number): DayPart` (00–05 nachts, 06–11 ochtends, 12–17 middags, 18–23 avonds)
  - `spokenTime(t: Time, opts?: { withDayPart?: boolean }): string`
  - `formatDigital(t: Time): string` → `"HH:MM"`
  - `sameOnDial(a: Time, b: Time): boolean` (equal hour % 12 and minute)

The phrasing rules are the spec's table. Number words for 1–14 are `één twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien`. Hour words use the 12-hour cycle (0 and 12 → `twaalf`, 1 → `één`). A single minute reads `één over drie` *(builder's call, fixed here)*.

- [ ] **Step 1: Scaffold**

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend && npm i roughjs framer-motion @fontsource/patrick-hand
npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom
```

Add `"test": "vitest run"` to the scripts. In `vite.config.ts`, set `test.environment = "jsdom"` and `server.proxy["/api"] = "http://localhost:8000"`.

- [ ] **Step 2: Write the failing tests**

```ts
const cases: [number, number, string][] = [
  [3,0,"drie uur"],[3,1,"één over drie"],[3,5,"vijf over drie"],[3,7,"zeven over drie"],
  [3,15,"kwart over drie"],[3,20,"tien voor half vier"],[3,22,"acht voor half vier"],
  [3,30,"half vier"],[3,38,"acht over half vier"],[3,40,"tien over half vier"],
  [3,45,"kwart voor vier"],[3,50,"tien voor vier"],[3,53,"zeven voor vier"],
  [12,30,"half één"],[0,0,"twaalf uur"],[11,45,"kwart voor twaalf"],[12,45,"kwart voor één"],
  [14,40,"tien over half drie"],[17,42,"twaalf over half zes"],[15,40,"tien over half vier"],
];
test.each(cases)("%i:%i → %s", (h, m, s) => expect(spokenTime({hour:h, minute:m})).toBe(s));

const dayCases: [number, number, string][] = [
  [15,0,"drie uur 's middags"],[0,0,"twaalf uur 's nachts"],[12,0,"twaalf uur 's middags"],
  [5,59,"één voor zes 's nachts"],[6,0,"zes uur 's ochtends"],[11,59,"één voor twaalf 's ochtends"],
  [18,0,"zes uur 's avonds"],[23,45,"kwart voor twaalf 's avonds"],[20,15,"kwart over acht 's avonds"],
];
test.each(dayCases)("%i:%i with day part → %s", (h, m, s) =>
  expect(spokenTime({hour:h, minute:m}, {withDayPart:true})).toBe(s));

const allTimes = Array.from({length: 1440}, (_, i) => ({hour: Math.floor(i/60), minute: i%60}));
test("every minute of the day is unique with day part", () =>
  expect(new Set(allTimes.map(t => spokenTime(t, {withDayPart:true}))).size).toBe(1440));
test("12-hour cycle: h and h+12 read the same, 720 unique", () => {
  for (const t of allTimes.slice(0, 720)) expect(spokenTime({...t, hour: t.hour+12})).toBe(spokenTime(t));
  expect(new Set(allTimes.slice(0, 720).map(t => spokenTime(t))).size).toBe(720);
});
test("'uur' only on the whole hour, no forbidden words", () => {
  for (const t of allTimes) {
    const s = spokenTime(t);
    expect(s.endsWith(" uur")).toBe(t.minute === 0);
    expect(s).not.toMatch(/vijftien|twintig|dertig|veertig|vijftig/);
  }
});
test("formatDigital pads", () => expect(formatDigital({hour:3, minute:5})).toBe("03:05"));
```

- [ ] **Step 3: Run** `npm test` → FAIL
- [ ] **Step 4: Implement** `rng.ts` and `dutchTime.ts`
- [ ] **Step 5: Run** → PASS
- [ ] **Step 6: Commit** — `feat(frontend): scaffold and Dutch time phrasing`

---

### Task 6: Question generators

**Files:**
- Create: `frontend/src/time/situations.ts`, `frontend/src/time/questions.ts`
- Test: `frontend/src/time/questions.test.ts`

**Interfaces:**
- Consumes: `Time`, `spokenTime`, `formatDigital`, `dayPart`, `sameOnDial`, `Rng`
- Produces:
  - `type LevelId = "time.analog.1" | … | "time.mix.3"` (13 ids, matching the backend)
  - `type ClockView = { analog?: Time; digital?: Time }`
  - `type Option = { time: Time; label?: string; analog?: boolean; digital?: boolean }`. It shows a label, an analog clock, or a digital clock.
  - `type ChooseQuestion = { kind: "choose"; prompt: string; show: ClockView; options: Option[]; correctIndex: number }`
  - `type SetQuestion = { kind: "set"; prompt: string; show: ClockView; target: Time; step: 1 | 5 }`
  - `type Question = ChooseQuestion | SetQuestion`
  - `generateLevel(levelId: LevelId, rng: Rng): Question[]` returns 10 questions, with no repeated target time inside a level
  - `mistakeVariants(t: Time): Time[]` returns wrong-but-plausible times in this order:
    - hour −1 and +1 with the same minute (*half drie* vs *half vier*)
    - swapped hands (hour ↔ minute/5) when the minute is a multiple of 5
    - ±12 h
    - ±10 h (15 ↔ 05)
    - minute mirrored around the half: 15↔45, 20↔40, 25↔35, m ↔ 60−m (same hour)
  - `SITUATIONS: { text: string; fromHour: number; toHour: number }[]`

**Target pools** (hour range × minutes):
- **Analog** (hours 1–12): L1 `{0}`, L2 `{30}`, L3 `{15,45}`, L4 `{5,10,20,25,35,40,50,55}`, L5 every minute not divisible by 5.
- **Digital L1:** hours 1–12, `{0}`.
- **Digital L2:** hours 13–23 and 0, `{0}`.
- **Digital L3–L5:** hours 0–23, with the analog L3, L4 and L5 minute sets.
- **Mix 1:** hours 0–23, `{0,15,30,45}`.
- **Mix 2 and 3:** hours 0–23 (mix 3: the situation's hours), minutes in 5-minute steps.

**Formats** (each level picks evenly at random between its formats). Dutch copy is fixed:

| Level | Format A | Format B |
|---|---|---|
| analog.* | show analog, options spoken (no day part), prompt `Hoe laat is het?` | prompt `Welke klok staat op {spoken}?`, options analog clocks |
| digital.1 | show digital, options spoken (no day part), `Hoe laat is het?` | `Hoe schrijf je {spoken} op een digitale klok?`, options digital |
| digital.2–5 | as digital.1 but spoken **with** day part | same, with day part |
| mix.1 | show analog, `Het is {dayPart}. Welke digitale tijd hoort bij deze klok?`, options digital | show digital, `Welke klok hoort bij {HH:MM}?`, options analog |
| mix.2 | `set`: show digital, `Zet de klok op {HH:MM}`, step 5 | — |
| mix.3 | `{situation text with spoken+day part} Welke tijd is dat?`, options digital | — |

For mix.3, `{t}` in the situation text is replaced by the spoken time with day part.

**Options** come in sets of 4: the correct time, then up to 3 from `mistakeVariants` (shuffled and filtered to hours 0–23), topped up from the level pool. Then everything is shuffled.

Options must be distinct:
- **On the dial** (`sameOnDial`) when shown as analog or as spoken without day part.
- **By exact 24-hour time** when shown as digital or spoken with day part. Mix.1 format A deliberately keeps the ±12 h twin, because the prompt states the day part.

`SITUATIONS` *(copy fixed here)*:

| Text | Hours |
|---|---|
| De school begint om {t}. | 8–8 |
| School gaat uit om {t}. | 14–15 |
| Het ontbijt is om {t}. | 7–8 |
| De zwemles begint om {t}. | 9–11 |
| Opa en oma komen om {t}. | 13–16 |
| We eten om {t}. | 17–18 |
| De film begint om {t}. | 19–20 |
| Amany gaat naar bed om {t}. | 19–20 |

- [ ] **Step 1: Write the failing tests** — for every `LevelId`, 200 seeded levels:

```ts
test.each(ALL_LEVEL_IDS)("%s invariants", (id) => {
  for (let seed = 0; seed < 200; seed++) {
    const qs = generateLevel(id, mulberry32(seed));
    expect(qs).toHaveLength(10);
    const targets = qs.map(targetOf);
    expect(new Set(targets.map(formatDigital)).size).toBe(10);
    for (const q of qs) {
      expect(inPool(id, targetOf(q))).toBe(true);
      if (q.kind === "choose") {
        expect(q.options).toHaveLength(4);
        expect(q.options[q.correctIndex].time).toEqual(targetOf(q));
        expect(optionsDistinct(id, q)).toBe(true);
      }
    }
  }
});
test("digital.2+ spoken labels carry a day part; digital.1 and analog never do", ...);
test("mistakeVariants(3:30) contains 2:30, 4:30, 15:30 and 6:15", ...);
test("mix.2 is all set questions with step 5", ...);
```

`targetOf`, `inPool` and `optionsDistinct` are small helpers inside the test file that encode the pool and distinctness rules above. Analog L1 has only 12 hours, which is still ≥ 10 distinct targets.

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implement** `situations.ts` and `questions.ts`
- [ ] **Step 4: Run** → PASS
- [ ] **Step 5: Commit** — `feat(frontend): level question generators with realistic distractors`

---

### Task 7: Level-run state machine

**Files:**
- Create: `frontend/src/game/levelRun.ts`
- Test: `frontend/src/game/levelRun.test.ts`

**Interfaces:**
- Produces:
  - Constants: `QUESTIONS_PER_LEVEL = 10`, `PENALTY_SECONDS = 5`, `MAX_MISTAKES = 5`, `FEEDBACK_MS = 700`
  - `type RunState = { questionIndex: number; mistakes: number; secondsLeft: number; status: "playing" | "feedback" | "passed" | "failed"; failReason?: "time" | "mistakes"; paused: boolean; penaltyCount: number }`
  - `type RunAction = { type: "answer"; correct: boolean } | { type: "tick"; seconds: number } | { type: "feedbackDone" } | { type: "pause" } | { type: "resume" }`
  - `initRun(budgetSeconds: number): RunState`
  - `runReducer(s: RunState, a: RunAction): RunState`

Rules:
- `answer` is only accepted when `status === "playing" && !paused`.
  - A correct answer moves to `feedback`.
  - A wrong answer adds 1 to `mistakes` and to `penaltyCount` (which keys the "−5" animation), and takes 5 off `secondsLeft`. Reaching 5 mistakes means `failed/mistakes`. Reaching `secondsLeft ≤ 0` means `failed/time`, with secondsLeft clamped to 0.
- `feedbackDone` moves to the next question, or to `passed` after question 10.
- `tick` only counts while `playing && !paused`. Feedback time is free.

- [ ] **Step 1: Write the failing tests**

```ts
test("ten correct answers pass with time left", ...);          // loop answer+feedbackDone ×10 → passed
test("wrong answer costs 5 seconds and stays on question", ...); // secondsLeft 115, questionIndex 0
test("fifth mistake fails", ...);                               // failReason "mistakes"
test("penalty can run out the clock", ...);                     // init(4) + wrong → failed/time, secondsLeft 0
test("tick to zero fails on time", ...);
test("answers are ignored during feedback", ...);               // answer correct ×2 → still index 0 in feedback; wrong during feedback → no penalty
test("pause stops ticks and answers", ...);                     // pause, tick 30 → unchanged; resume, tick 1 → −1
test("feedback time is not counted", ...);
```

Each test asserts exact field values.

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** → PASS
- [ ] **Step 5: Commit** — `feat(frontend): level run state machine`

---

### Task 8: Clocks

**Files:**
- Create: `frontend/src/time/clockGeometry.ts`, `frontend/src/components/AnalogClock.tsx`, `DigitalClock.tsx`, `SettableClock.tsx`
- Test: `frontend/src/time/clockGeometry.test.ts`

**Interfaces:**
- Consumes: `Time`, `formatDigital`
- Produces:
  - `handAngles(t: Time): { hour: number; minute: number }` (degrees clockwise from 12: `minute*6`, `(hour%12)*30 + minute*0.5`)
  - `pointToAngle(dx: number, dy: number): number` (0–360, clockwise from 12, screen coordinates with y down)
  - `dragMinuteHand(dial: number, angle: number, step: 1 | 5): number`. `dial` is minutes 0–719 on a 12-hour dial. The new minute is the angle snapped to `step`. If the old minute was ≥ 45 and the new one is < 15, the hour goes up by one. If old < 15 and new ≥ 45, the hour goes down by one. Wraps mod 720.
  - `dragHourHand(dial: number, angle: number): number`. Hour = `round((angle − minute*0.5)/30) mod 12`, keeping the minute.
  - `dialMatches(dial: number, t: Time): boolean`
  - `<AnalogClock time={Time} size?={number} />`: a roughjs-drawn face with numbers 1–12 and minute ticks. The hour hand is short, thick, and dark blue. The minute hand is long, thin, and coral.
  - `<DigitalClock time={Time} />`: a big rounded LCD-style box showing `HH:MM`.
  - `<SettableClock step={1|5} value={number} onChange={(dial:number)=>void} />`: pointer-events drag on either hand, using geared logic, with a ≥ 64px hit area on each hand tip. The value starts at 0 (12:00).

- [ ] **Step 1: Write the failing tests**

```ts
test("half past three hour hand sits between 3 and 4", () => expect(handAngles({hour:15, minute:30}).hour).toBe(105));
test("dragging minute hand forward past 12 increments hour", () => expect(dragMinuteHand(3*60+55, 6, 5)).toBe(4*60+0));
test("dragging minute hand back past 12 decrements hour", () => expect(dragMinuteHand(4*60+0, 330, 5)).toBe(3*60+55));
test("minute snaps to step", () => expect(dragMinuteHand(0, 32, 5) % 60).toBe(5));
test("11:55 forward wraps to 12:00", () => expect(dragMinuteHand(11*60+55, 0, 5)).toBe(0));
test("dragging hour hand keeps minutes", () => expect(dragHourHand(3*60+30, 135)).toBe(4*60+30));
test("dialMatches ignores am/pm", () => expect(dialMatches(3*60+15, {hour:15, minute:15})).toBe(true));
test("pointToAngle", () => { expect(pointToAngle(0,-1)).toBe(0); expect(pointToAngle(1,0)).toBe(90); });
```

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implement** the geometry, then the three components
- [ ] **Step 4: Run** → PASS
- [ ] **Step 5: Manual check** — temporarily render the clocks in `App.tsx`, run `npm run dev`, drag the hands on a tablet or in touch emulation, and confirm the hour hand follows the minutes.
- [ ] **Step 6: Commit** — `feat(frontend): analog, digital and settable clocks`

---

### Task 9: API client, sound, theme, PIN screen and hub

**Files:**
- Create: `frontend/src/lib/api.ts`, `frontend/src/lib/sound.ts`, `frontend/src/theme.css`, `components/SketchButton.tsx`, `components/MuteButton.tsx`, `screens/PinScreen.tsx`, `screens/HubScreen.tsx`
- Modify: `frontend/src/App.tsx`, `frontend/src/main.tsx`
- Test: `frontend/src/lib/api.test.ts`

**Interfaces:**
- Produces:
  - Types mirroring the backend JSON: `GameState`, `LevelState`, `FigureState`, `ChestResult`, `CompleteResult = { stars: number; chest: ChestResult; state: GameState }`, `GoldenResult = { chest: ChestResult; state: GameState }`
  - `class UnauthorizedError extends Error`, `class ApiError extends Error { status: number }`
  - `login(pin: string): Promise<void>`, `getState(): Promise<GameState>`, `completeLevel(levelId: LevelId, runId: string, secondsLeft: number): Promise<CompleteResult>`, `buyGoldenChest(requestId: string): Promise<GoldenResult>`
  - `type Screen = { name: "pin" } | { name: "hub" } | { name: "levels" } | { name: "play"; levelId: LevelId } | { name: "result"; levelId: LevelId; outcome: … } | { name: "chest"; chest: ChestResult } | { name: "album" }`. App keeps `screen` and `gameState` in `useState`, with no router.
  - `playSound(name: "correct" | "wrong" | "fail" | "pass" | "wobble" | "reveal"): void` uses synthesized Web Audio tones (soft sine or triangle, never harsh). `isMuted()` and `setMuted(m: boolean)` are persisted in localStorage, wrapped in try/catch.

Theme (`theme.css`) tokens on `:root`:
- background `#FFF8EC`, ink `#3B3355`, accents `#FFB4A2 #A0D8EF #B9E4C9 #FFE29A #CDB4DB`
- rarity colours: gewoon `#8BC48A`, zeldzaam `#4FA3E0`, episch `#A45FC7`, legendarisch `#F2B705`
- font `"Patrick Hand"` (`@fontsource/patrick-hand` imported in `main.tsx`)
- `SketchButton` uses a 3px ink border with the irregular hand-drawn radius `255px 15px 225px 15px / 15px 225px 15px 255px`, a min height of 64px, and a slight hover/tap tilt
- Layouts work in both tablet orientations and are optimised for landscape. Clock and options sit side by side in landscape and stacked in portrait.

Screens:
- **App start:** `getState()`. On `UnauthorizedError` it shows the PIN screen. Any later `UnauthorizedError` also returns to the PIN screen.
- **PinScreen:** title `Wat is de geheime code?`, a 3×4 numpad (digits, ⌫, `OK`), and dots for the typed digits. A wrong PIN shows `Oeps, dat is niet goed. Probeer het nog eens!`. A 429 shows `Even wachten en dan opnieuw proberen.`.
- **HubScreen:** the header `Amany's Schatkist`, a coin count `🪙 {coins}`, and the `MuteButton`, which also sits fixed top-right on every screen. Tiles are `Klokkijken` (active → levels), `Tafels` and `Rekenen` (greyed, with the label `binnenkort`), plus a `Mijn verzameling` button.

- [ ] **Step 1: Write the failing tests** (mock `fetch`)

```ts
test("401 raises UnauthorizedError", ...);       // getState with fetch → 401
test("other errors raise ApiError with status", ...); // 409 from completeLevel
test("completeLevel posts run_id and seconds_left", ...); // asserts URL, method, body
```

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implement** the API client, sound, theme, components, the two screens, and App wiring
- [ ] **Step 4: Run** `npm test` → PASS
- [ ] **Step 5: Manual check** — backend on 8000 plus `npm run dev`: the PIN screen appears, a wrong PIN shows the message, and the right PIN shows the hub. Reloading stays logged in.
- [ ] **Step 6: Commit** — `feat(frontend): api client, theme, sound, PIN and hub screens`

---

### Task 10: Level map, play screen and result screen

**Files:**
- Create: `frontend/src/game/useLevelRun.ts`, `screens/LevelMapScreen.tsx`, `screens/PlayScreen.tsx`, `screens/ResultScreen.tsx`
- Modify: `frontend/src/App.tsx`
- Test: `frontend/src/screens/PlayScreen.test.tsx`

**Interfaces:**
- Consumes: Tasks 6–9
- Produces:
  - `useLevelRun(budgetSeconds: number): { state: RunState; answer(correct: boolean): void }`. It ticks every 100 ms. It dispatches `pause` and `resume` on `document.visibilitychange`, and dispatches `feedbackDone` after `FEEDBACK_MS`.
  - `<PlayScreen levelId budgetSeconds questions? onFinish={(r: { passed: true; runId: string; secondsLeft: number } | { passed: false; reason: "time" | "mistakes" }) => void} onQuit={() => void} />`. `questions` defaults to `generateLevel(levelId, Math.random)` and is injectable for tests. `runId` comes from `crypto.randomUUID()` and is created once per attempt.

LevelMapScreen:
- Three columns or rows headed `Wijzerklok`, `Digitale klok`, `Klokken-mix`.
- Each level button shows its index, its title, best stars (☆/★), or a 🔒 when locked.
- A `Terug` button.

PlayScreen:
- At the top: a progress dots row (10), an hourglass/bar draining with `secondsLeft / budget`, and 5 hearts that empty on each mistake.
- Then `prompt` and `show` (the clocks), and the options as a 2×2 grid of `SketchButton`s. For a set question, a `SettableClock` with a `Controleer` button.
- **Correct:** green glow, `Goed zo!`, sound `correct`.
- **Wrong:** shake, the tapped option is disabled with a red outline, a "−5" pop keyed on `penaltyCount`, sound `wrong`.
- A wrong `Controleer` costs the same penalty, and the hands stay put so she can adjust.

ResultScreen:
- **Passed:** it calls `completeLevel` once (guarded with a ref), then shows `Goed gedaan!`, 1–3 stars animated in, and the button `Open je schatkist!` → chest screen.
- **Network failure:** `Oeps, er ging iets mis.` with a `Probeer opnieuw` button that resends the same `runId`.
- **Failed:** `De tijd is op!` or `Oeps, te veel foutjes!`, with `Probeer opnieuw` (new attempt) and `Terug` (level map).

- [ ] **Step 1: Write the failing test** (render with two fixed choose questions)

```ts
test("wrong option shows −5, gets disabled, and keeps the question", async () => {
  // click a wrong option → getByText("−5") visible, that button disabled, prompt unchanged
});
test("onFinish called with passed after all questions answered correctly", ...); // fake timers
```

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implement** the hook and the screens, and wire them in App
- [ ] **Step 4: Run** `npm test` → PASS
- [ ] **Step 5: Manual check** — play `Hele uren` end to end. Confirm the penalty, the 5-mistake fail, and timeout. Switch tabs mid-level and confirm the timer paused.
- [ ] **Step 6: Commit** — `feat(frontend): level map, play and result screens`

---

### Task 11: Chest opening and album

**Files:**
- Create: `screens/ChestScreen.tsx`, `screens/AlbumScreen.tsx`, `components/FigureCard.tsx`
- Modify: `frontend/src/App.tsx`

**Interfaces:**
- Consumes: `ChestResult`, `GameState`, `buyGoldenChest`, `playSound`
- Produces:
  - `<FigureCard figure={FigureState} hidden?={boolean} />`. It shows the emoji in a sketchy frame coloured by rarity, with the name and the rarity label (`Gewoon`, `Zeldzaam`, `Episch`, `Legendarisch`). When `hidden`, it shows a dark silhouette circle with `?`. When `image` is set, the image replaces the emoji.
  - `<ChestScreen chest={ChestResult} figures={FigureState[]} onDone={() => void} />`

ChestScreen:
- A big chest with the text `Tik op de kist!`.
- Tapping (only once) plays a 1.2 s wobble with the `wobble` sound, then a burst. The `FigureCard` scales in with a glow in its rarity colour (stronger for episch and legendarisch) and the `reveal` sound.
- A new figure gets the label `Nieuw!`. A duplicate shows `Die had je al! +{coins_gained} munten`.
- A `Verder` button leads to the level map, or back to the album after a golden chest.

AlbumScreen:
- The title `Mijn verzameling` and the counter `{found} / 24 gevonden`.
- A grid of every figure, grouped by rarity, with unfound figures hidden. Each owned figure shows a `×{count}` badge when the count is above 1.
- A `Gouden kist (15 🪙)` button, disabled with less than 15 coins. It calls `buyGoldenChest(crypto.randomUUID())`, then opens the ChestScreen.
- A `Terug` button.

- [ ] **Step 1: Implement** the components and screens
- [ ] **Step 2: Run** `npm test` → PASS (no regressions)
- [ ] **Step 3: Manual check** — win a level and open the chest. Double-tapping the chest gives one reveal. Check that the album counts are right. Set coins with `sqlite3 backend/data/amany.db "UPDATE wallet SET coins=20"`, then buy a Gouden kist and confirm the result is not gewoon.
- [ ] **Step 4: Commit** — `feat(frontend): chest opening and collection album`

---

### Task 12: Production run and tunnel docs

**Files:**
- Create: `README.md`, `backend/.env.example`

- [ ] **Step 1: Write `README.md`** (English) covering:
  - **Requirements:** uv, Node 20+, cloudflared (or ngrok).
  - **Development:**
    - backend: `cd backend && AMANY_PIN=… AMANY_SECRET=… uv run uvicorn --factory amany_game.main:app_from_env --reload --port 8000`
    - frontend: `cd frontend && npm run dev`
  - **Play:**
    - `cd frontend && npm run build`, then start the backend without `--reload`
    - open `http://localhost:8000`
  - **Tunnel:** `cloudflared tunnel --url http://localhost:8000`. Set `AMANY_COOKIE_SECURE=true` when serving over the https tunnel.
  - **Environment variables:** use `AMANY_SECRET` (a long random string, e.g. `openssl rand -hex 32`) and a PIN of at least 6 digits.
  - **Tests:** `cd backend && uv run pytest`; `cd frontend && npm test`.
  - **Adding figure art:** set `image` in `figures.py` and put the file in `frontend/public/figures/`.
- [ ] **Step 2: Verify end to end** — build, start the backend, open the app through the tunnel URL on the tablet, log in, play a level, open a chest, check the album, then restart the server and confirm the progress and login persist.
- [ ] **Step 3: Run all tests** — `uv run pytest -q` and `npm test` → all PASS
- [ ] **Step 4: Commit** — `docs: README for running, tunnelling and testing`
