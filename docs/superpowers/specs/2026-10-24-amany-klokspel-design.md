# Amany's Schatkist — Klokspel (telling-time game) design

Date: 2026-10-24
Status: approved by Daan

## Intent

A learning game built for one person: Amany, a 9-year-old Dutch girl. It should make practising school skills feel like playing a game. It plays as levels that get harder, and clearing a level earns a treasure chest holding a collectible figure. Higher levels give better odds of rare figures.

The app is a hub of mini-games, one per skill. **The first and only game in this build is telling time (klokkijken).** Later games such as multiplication tables or other math will plug into the same hub, and they share the same chests and figure collection.

She plays on a tablet with her tutor Cynthia beside her. **The game drills and rewards, and Cynthia explains.** When Amany gets something wrong, Cynthia talks her through why. The game doesn't need to teach concepts by itself.

All player-facing text is **Dutch**. Code, comments and docs are in English.

## Where she is now

- **Analog:** she reads whole hours and gets confused by any other minute-hand position.
- **Digital (24-hour, Dutch convention):** she reads hours up to 12 and gets confused by 13–24.

The level ladder starts at what she already knows, as a confidence win, and climbs from there.

## Goals

- Practise analog clock reading, 24-hour digital reading, and Dutch spoken time (*kwart over*, *vijf voor half*, *tien over half drie*, …) in small steps.
- Make guessing costly so that tapping every button isn't a way through.
- Give a strong pull to keep playing through chests, rarity, and a collection to complete.
- Look colourful and light, in a drawn/illustrated style.
- Be structured so a second game (e.g. *tafels*) can be added later without reworking the hub, chests or collection.

## Non-goals (this build)

- Multiple players or accounts. There is one player, Amany.
- A tutor/parent dashboard, settings for Cynthia, or a review of wrong answers after a failed level.
- Any game other than the time game. The hub may show other tiles as "binnenkort" (coming soon).
- Typing answers. Input is tapping and dragging only.
- Real money, ads, or anything purchasable.
- Online multiplayer, leaderboards, or social features.

## Anti-goals (would make it a failure even if it works)

- **Wrong Dutch time phrasing.** For example, marking *half drie* as 3:30 (it's 2:30), or *twintig over drie* where Dutch uses *tien voor half vier*. A game that teaches the wrong thing is worse than none. The phrase generator must be correct and thoroughly tested.
- **Button-bashing works.** Guessing must cost more than thinking.
- **Feeling punishing or babyish.** Mistakes cost time but never shame. No game-over screens, lives, or harsh sounds.
- **Real Disney (or other) characters.** All figures are original.

## Constraints and decided choices

These were decided by the user (Daan):

- **Frontend:** React web app.
- **Backend:** FastAPI (Python), with **uv** as the Python dependency manager.
- **Database:** SQLite or Postgres was left open. Daan listed both, and SQLite is my recommendation for a single player (see calls).
- **Device:** tablet, so the design is touch-first.
- **Hosting:** runs locally on Daan's machine, exposed through a tunnel to a public URL.
- **Language:** Dutch UI. Digital clocks use the 24-hour format (Dutch convention).
- **Wrong answer:** a 5-second penalty against a level timer.
- **Failed level:** just retry. No review screen.
- **Mistake limit:** the 5th wrong tap in a level fails it.
- **Inclusive figures:** Dutch and Arabic names in the set.
- **Style:** colourful, light, drawing-like.
- **Figures:** I invent them, and Daan checks the set (below).

## How the game plays

### Hub

The home screen shows game tiles. "Klokkijken" is active, and one or two greyed tiles say "binnenkort". The hub also links to the **collection album** (*Mijn verzameling*) and shows the coin count.

### Inside the time game: tracks and levels

There are three tracks, each a short ladder of levels. Each level unlocks after the previous level in the same track is passed.

**Analog track (*Wijzerklok*)**

| # | Content | Example |
|---|---------|---------|
| 1 | Whole hours | 3:00 → *drie uur* |
| 2 | Half hours | 3:30 → *half vier* |
| 3 | Quarters | *kwart over drie*, *kwart voor vier* |
| 4 | Five-minute steps, incl. around the half | *tien voor half vier*, *vijf over half vier*, *tien voor vier* |
| 5 | Any minute | *zeven over drie*, *acht voor half vier* |

**Digital track (*Digitale klok*, 24-hour)**

| # | Content | Example |
|---|---------|---------|
| 1 | Hours 1–12 | 03:00 → *drie uur* |
| 2 | Hours 13–24 (00) | 15:00 → *drie uur 's middags* |
| 3 | Half and quarter hours, full 24h | 15:30 → *half vier 's middags*, 20:15 → *kwart over acht 's avonds* |
| 4 | Five-minute steps as spoken Dutch | 14:40 → *tien over half drie 's middags* |
| 5 | Any minute | 17:42 → *twaalf over half zes 's middags* |

**Combined track (*Klokken-mix*)** unlocks once level 3 of both the analog and digital tracks is passed:

| # | Content | Minute steps | Chest odds row |
|---|---------|--------------|----------------|
| 1 | Match an analog clock to the right 24-hour digital time, and the reverse | halves and quarters | Level 3 |
| 2 | Set the analog hands (drag) to a shown digital time | five minutes | Level 4 |
| 3 | Day-part situations: *"School gaat uit om kwart over drie 's middags. Welke tijd is dat?"* → 15:15 | five minutes | Level 5 |

*(my call: content and odds climb together, so the combined track can't be used to farm good chests)*

### Question types

- **Kies het antwoord:** a clock (analog and/or digital) plus 3–4 big answer buttons. The answers are spoken Dutch, digital times, or small analog clocks, depending on the level.
- **Zet de klok:** drag the hands, then tap *Controleer*. The hands are **geared** like a real clock *(my call)*. Dragging the minute hand moves the hour hand along with it, and dragging the hour hand moves the time by whole hours. The minute hand snaps to 5-minute steps, or to 1 minute in the "any minute" levels. Because the hour hand moves with the minutes, at 3:30 it sits between 3 and 4. This matters, because it's the visual cue behind *half vier*. The answer check compares only the resulting time (12-hour).
- The digital-track levels 2+ should include questions in both directions: digital → spoken, and spoken (with *'s ochtends / 's middags / 's avonds / 's nachts*) → digital.

**Distractors (wrong options) should be the mistakes a child actually makes**, not random times:
- *half drie* vs *half vier* (the off-by-one-hour error)
- swapping the hour and minute hand
- 15:00 vs 05:00 vs 13:00
- *kwart over* vs *kwart voor*
- *tien voor half* vs *tien over half*

### Dutch time phrasing rules (must be exact)

For hour H and the next hour H+1, with numbers written as words (*een … twaalf*):

| Minutes | Phrase |
|---------|--------|
| 0 | *H uur* |
| 1–14 | *m over H* (e.g. *vijf over drie*, *zeven over drie*) |
| 15 | *kwart over H* |
| 16–29 | *(30−m) voor half H+1* (e.g. 20 → *tien voor half vier*, 22 → *acht voor half vier*) |
| 30 | *half H+1* |
| 31–44 | *(m−30) over half H+1* (e.g. 40 → *tien over half vier*) |
| 45 | *kwart voor H+1* |
| 46–59 | *(60−m) voor H+1* |

- Spoken Dutch uses the 12-hour cycle. 15:40 is *tien over half vier*, and 12:30 is *half een*.
- **Day part** (*'s nachts* 00:00–05:59, *'s ochtends* 06:00–11:59, *'s middags* 12:00–17:59, *'s avonds* 18:00–23:59) is added to spoken times **in digital levels 2–5 and combined level 3 only**. Spoken answers in those levels always carry it, because that's how *half vier* is told apart between 03:30 and 15:30. Digital level 1 (01:00–12:00) and the whole analog track use spoken times without a day part. The phrase generator takes a `with_day_part` flag. *(my call)*
- Single minutes are written in words (*een minuut over drie* or *een over drie*; pick one consistently). Builder's call; the shorter form is fine.

This module needs exhaustive unit tests covering every minute of the day.

### Level flow, timer and penalty

- A level is **10 questions** against a **level timer**, shown as a draining hourglass or bar.
- **Starting budget:** about **2 minutes** in the early levels of each track, tightening as levels climb. The early levels should be generous enough that pressure is really only felt when guessing.
- **Right answer:** a short happy animation and sound, then on to the next question.
- **Wrong answer:** **−5 seconds** with a visible "−5" pop and a gentle shake. **She stays on the same question and must try again.** This is what makes button-bashing expensive.
- **Mistake limit:** the **5th wrong tap** in a level ends it immediately (decided by Daan). Honest mistakes have room, but tapping through every option always fails.
- **Pass:** all 10 answered before time runs out, with fewer than 5 wrong taps.
- **Fail:** time runs out, or the mistake limit is reached. A friendly screen (*"De tijd is op!"* or *"Oeps, te veel foutjes!"*) is shown with a *Probeer opnieuw* button. No review of mistakes.
- A small row of 5 hearts or stars could show the remaining mistakes (builder's call on visuals).
- **Stars** on pass, based on time left:
  - ★★★ if ≥ 50% of the budget is left
  - ★★ if ≥ 25% is left
  - ★ otherwise
- The best stars per level are saved and shown on the level map.

### Chests and figures

- Every **passed** level gives a chest, including replays of already-passed levels. Level-based odds already stop farming easy levels from being worthwhile.
- **Opening:** she taps the chest, it wobbles with some suspense, bursts open, and the figure appears with a glow in its rarity colour.
- **Rarity tiers:** *Gewoon* (common), *Zeldzaam* (rare), *Episch* (epic), *Legendarisch* (legendary).
- **Odds** depend on how far up the ladder the level is (overall difficulty) and the stars earned. Starting values for the builder to tune:

| | Gewoon | Zeldzaam | Episch | Legendarisch |
|---|---|---|---|---|
| Level 1–2 | 75% | 22% | 3% | 0% |
| Level 3 | 60% | 30% | 9% | 1% |
| Level 4 | 45% | 35% | 16% | 4% |
| Level 5 / combined | 30% | 38% | 24% | 8% |

  Each star above one shifts about 5 percentage points from *Gewoon* to the higher tiers.
- **Duplicates** turn into **munten** (coins): Gewoon 1, Zeldzaam 3, Episch 8, Legendarisch 20.
- **Munten** can buy a **Gouden kist** (golden chest) in the album for 15 coins. It guarantees *Zeldzaam* or better, so duplicates are never a dud.
- **Album (*Mijn verzameling*):** a grid of every figure. Found figures are shown in full colour with their name. Unfound ones are dark silhouettes with "?". A counter shows *12 / 24 gevonden*.

### Figure set (draft — Daan to check)

All original characters in a warm, storybook style. There are 24 in total, and the data model must make adding more trivial. Amany is Dutch-Moroccan, so the set mixes Dutch and Arabic names and includes a few characters from Moroccan surroundings (decided by Daan).

**Gewoon (10)**
- Pip de Egel: a hedgehog with a tiny backpack
- Lotje Lieveheersbeestje: a ladybird with a polka-dot umbrella
- Yusuf de Bakkerbeer: a bear in an apron with a stack of warm msemen
- Zina de Woestijnvos: a fennec fox with huge ears and a striped scarf
- Mo de Muis: a mouse wearing a thimble as a hat
- Kiki de Kikker: a frog with a crown that's too big
- Olli de Uil: an owl with round glasses and a pocket watch
- Samira de Schildpad: a turtle with a flower garden on her shell
- Bo de Bij: a bee carrying a honey pot
- Karim de Kameel: a cheerful camel with a colourful woven saddle

**Zeldzaam (7)**
- Prinses Yasmina: a princess in a dress of jasmine flowers
- Ridder Klaas: a small knight with a wooden sword and a big helmet
- Zeemeermin Nour: a mermaid whose seashell necklace glows
- Tovenaar Tijmen: a wizard whose hat is covered in clocks
- Pompoen het Draakje: a little orange baby dragon
- Luna de Eenhoorn: a unicorn with a rainbow mane
- Kapitein Koen: a pirate parrot with an eyepatch

**Episch (4)**
- Koningin Sneeuwvlok: an ice queen with a snowflake staff
- Feeënkoningin Layla: a night fairy queen with moonlit wings and a lantern
- Zilvervleugel: a silver-winged pegasus
- Juffrouw Tik-Tak: a clockwork doll with a key in her back

**Legendarisch (3)**
- De Tijdfee: the time fairy who guards every clock in the world
- Goudvuur: a golden dragon
- Sterrenprinses Amira: a princess made of starlight

### Look and feel

- Colourful, light background (cream or pastel sky, not white), and a **hand-drawn / sketchy look**: wobbly outlines, crayon-like fills, and a rounded handwriting-style font.
- Big touch targets of at least about 64px, and nothing that needs precision tapping.
- Clocks are large and clearly drawn. The analog clock has numbers 1–12 and minute tick marks, and the hour and minute hands are clearly different (short and thick vs long and thin, with different colours).
- Sound effects for correct, wrong, chest opening and rarity reveal, with a mute toggle always visible.
- Works in both tablet orientations, optimised for landscape.

### Access and persistence

- A **PIN screen** at the entrance, because the app is reachable over a public tunnel. A single PIN is set in server config (env var). After a correct PIN, the device stays logged in (long-lived cookie/session) so Amany doesn't need to re-enter it every time.
- Saved per player (there is one player): level unlocks, best stars per level, owned figures (with counts), and coins. Progress must survive server restarts.
- The backend owns persistence and the chest roll, so inventory and coins don't live in browser storage. The frontend reports a level result (level, passed, time left), and the server trusts it and rolls the chest. Server-side verification of a run is **not** needed, because the only player is a 9-year-old. *(my call)* Question generation may live in the frontend or the backend (builder's call). Correctness of phrasing is what matters.

## My calls (made during design, not explicitly agreed by Daan)

- **SQLite** over Postgres: one player, zero setup, and a single file to back up.
- **TypeScript + Vite** for the React app.
- The game name *Amany's Schatkist* and the Dutch screen and track names used above.
- Pass rule (all 10 within time), star thresholds, starting timer budget, chest odds, coin values and Gouden kist price. These are all starting values to tune by playtesting.
- Replays of passed levels still earn chests.
- Combined track unlocks after level 3 of both other tracks.
- Every figure is original, and the figure list above is a draft.
- PIN gate with a remembered device.

## Left to the builder

- Project layout, state management, styling approach, and animation library.
- How the hand-drawn look is achieved (e.g. a sketchy SVG rendering library, a handwriting web font, CSS).
- How figure art is produced for this first build. Placeholder art is acceptable as long as figures are data-driven (id, name, rarity, description, image path) so real illustrations can be dropped in later.
- Which tunnel tool to document (cloudflared, ngrok, …).
- Exact animation and sound choices, within the "happy, gentle, never harsh" brief.
- Testing strategy beyond the must-have exhaustive tests for Dutch time phrasing and the chest odds.
