# Tafels (multiplication tables): design

The second mini-game in Amany's Schatkist, behind the **Tafels** tile on the hub. That tile currently shows "binnenkort".

## Why

Amany (9) needs to learn the multiplication tables up to 12. She plays on a tablet, with her tutor Cynthia beside her to explain. The clock game proved the formula works: short timed levels, a treasure chest per passed level, and a figure album. Tafels reuses all of that. Only the questions and the answer input are new.

## Goals

- All tables from 1 to 12, practised one at a time and then mixed, building up step by step.
- Two kinds of question:
  - **plain**: "3 × 8 = ?"
  - **missing number**: "? × 8 = 56"
- She **types** every answer on an on-screen calculator pad. No multiple choice, so guessing doesn't help.
- The same reward loop as the clock game.

## Non-goals

- Division, addition or any other arithmetic.
- Multipliers above 10. A table runs from 1 × n to 10 × n.
- Reciting the tables in order. Questions are always shuffled.
- Any change to the clock game, or to the database schema.

## Anti-goals (a failure even if it works)

- Questions with the table on the left. In tafel van 8 it is always "3 × 8", never "8 × 3".
- An input that is fiddly on a tablet, or that allows button-bashing without a cost.
- A level map so long that she can't see where she is.

## Decided by Daan

1. **Three columns** on the Tafels level map, a path from top to bottom in each:

   | Column | Levels | Questions |
   |---|---|---|
   | **Tafels** | tafel van 1 … tafel van 12 | plain only |
   | **Welk getal mist?** | ? × 1 … ? × 12 | missing number only |
   | **Tafel-mix** | mix 1–2 … mix 1–12 | both kinds, from all tables 1..n |

   That is 12 + 12 + 11 = 35 levels.
2. Within a table the table number is always on the right: `a × n`, where n is the table.
3. The missing-number questions come only **after** the plain version of that table (see unlock rules).
4. Plain levels are **shuffled**, not in order.
5. Answers are **typed on an on-screen calculator pad**.

## Rules (shared with the clock game unless stated)

- **Questions:** 10 per level.
- **Time:**
  - 3 minutes (180 s) per level for all 10 questions.
  - −5 s per wrong answer.
  - The 5th mistake fails the level.
  - A failed level simply retries.
- **Stars** come from the time left: ≥ 50% gives 3, ≥ 25% gives 2, otherwise 1.
- **Rewards:** passing opens a treasure chest. Chests, figures, album, coins and the golden chest are **shared** with the clock game: one collection.
- **Pausing:** the timer pauses when the tablet sleeps or the page is hidden (existing `useLevelRun`).

## Questions

All facts use a = 1..10 and table n = 1..12.

- **Plain level, tafel van n:** "a × n = ?" for a = 1..10. That is exactly 10 facts, so each appears once, in random order. Answer: a·n.
- **Missing-number level, ? × n:** "? × n = a·n" for a = 1..10, each once, in random order. Answer: a. The answer is unique because n ≥ 1.
- **Mix 1–n:**
  - 10 questions drawn from tables 1..n.
  - Each is plain or missing-number, 50/50.
  - No exact fact appears twice in one level. A fact means the same table, the same a and the same kind.
  - **At least 3 questions** come from the newest table n *(Claude's call)*. This keeps the new table from drowning in the easy ones.
  - Table 1 appears like any other table.
- **Display:** the equation is shown big, e.g. `3 × 8 = [  ]`, using the real "×" sign. The box shows what she has typed so far. For a missing-number question the box takes the first position: `[  ] × 8 = 56`.

## Answer pad

- **Keys:** 1–9, 0, ⌫ (erase) and **OK**. Big buttons in the existing SketchButton style, in a calculator/PIN-pad layout. The PIN screen's numpad is the closest model.
- **Input:** at most 3 digits, since the largest answer is 120. OK is disabled while the box is empty. A leading zero is ignored *(Claude's call)*.
- **Correct:** "Goed zo! ⭐" feedback, as in the clock game, then the next question.
- **Wrong:**
  - the box shakes, −5 s, and a mistake is counted;
  - the box is cleared;
  - **the same question stays** until she answers it right, as with the clock game.
- **Hardware keyboard (nice to have):** digit keys, Backspace and Enter also work, for playing on a laptop.

## Unlock rules (Claude's call, confirmed in conversation as a guess)

- **tafel van 1:** always open.
- **tafel van n:** opens after tafel van n−1.
- **? × 1:** opens after tafel van 1.
- **? × n:** opens after tafel van n **and** ? × (n−1).
- **mix 1–2:** opens after ? × 2.
- **mix 1–n:** opens after ? × n **and** mix 1–(n−1).

So a mix opens only once both kinds of question have been practised for every table in it.

## Chest odds tiers (Claude's call)

The clock game has odds tiers "1-2", "3", "4", "5" (see `frontend/src/game/chests.ts`). The further along, the better the odds:

| Table n | Tafels | Welk getal mist? and Tafel-mix |
|---|---|---|
| 1–3 | 1-2 | 3 |
| 4–6 | 3 | 4 |
| 7–9 | 4 | 5 |
| 10–12 | 5 | 5 |

## Screens

- **Hub:** the **Tafels** tile becomes active and opens the Tafels level map.
- **Level map:** the same look as the clock map.
  - Three columns titled **Tafels**, **Welk getal mist?** and **Tafel-mix**, each with its own colour.
  - The coin counter and "← Terug" go back to the hub.
  - Level titles: "Tafel van 8", "? × 8", "Mix 1 t/m 8". Locked levels show 🔒; open levels show their best stars.
  - 12 levels per column must still fit on a tablet in landscape without the map becoming a long scroll. Smaller level buttons are fine.
- **Play, result and chest:** the existing screens. The play screen shows the equation and the pad instead of clocks. The header (progress dots, hearts, timer bar, quit) is unchanged.
- **Returning:** after the result or chest, "Terug" returns to the **Tafels** map, not the clock map.

## Technical constraints

- Static app on GitHub Pages, with progress in Supabase (see `README.md`, `CLAUDE.md`).
- **No migration is needed.**
  - `level_progress` is keyed by any level id text.
  - `open_chest` is generic.
  - New level ids just appear.
- **Level ids:**
  - plain: `tafels.plain.1` … `tafels.plain.12`
  - missing number: `tafels.missing.1` … `tafels.missing.12`
  - mix: `tafels.mix.2` … `tafels.mix.12`
- **Where the game rules go:**
  - The level catalog, unlock rules, budgets and odds tiers go in `frontend/src/game/catalog.ts`, next to the clock levels.
  - `GameState.levels` will then contain both games. Each map shows only its own game's levels.
  - The `LevelId` type and `ALL_LEVEL_IDS` currently live in `time/questions.ts`, and `LevelState.track` is a clock-only union. The builder widens these to cover both games. Where the shared types live is the builder's call.
- **Question generation** for tafels lives in its own module, e.g. `frontend/src/tafels/`, with a seeded `Rng` as in `time/questions.ts`, so tests can replay levels.
- **Testing:** TDD as in the rest of the repo. Unit tests cover:
  - the generator: facts, table on the right, no duplicates, newest table ≥ 3 in mixes;
  - the unlock rules;
  - the pad input rules.
  - Screen tests cover typing a right and a wrong answer.
- **Text:** all game text is Dutch.

## Builder-check answers (Claude's calls)

- **Keep the two games apart.** `Level` and `LevelState` get a `game: 'time' | 'tafels'` field. Each map filters on game **and** track. Each game has its own unlock rules. Today `time.mix.*` and `tafels.mix.*` would both parse as track `mix`, and `isUnlocked` hard-codes `time.`; both must be fixed.
- **Clock code may change.** Refactoring it (shared level types, a generalised map screen) is allowed, as long as the clock game behaves exactly the same and its tests stay green.
- **How a mix is drawn:**
  - Exactly 5 plain and 5 missing-number questions, shuffled.
  - 3 questions come from the newest table n.
  - Each of the other 7 picks a table evenly from 1..n, which may be n again.
  - No **number pair** appears twice in one level. If "3 × 8" is in, "8 × 3" is not, in either kind.
- **Prompt line** above the equation:
  - plain: "Hoeveel is het?"
  - missing number: "Welk getal mist?"
- **Map buttons** for tafels show only the title and the stars, with no index number.
- **Every exit returns to the map of the game being played:** quitting during play, "Probeer opnieuw", "Terug" after a failed level, and after the chest. The app's screen state remembers the game.
- **Every wrong OK costs.** The box clears after a mistake, so typing the same wrong answer again is a fresh choice.
- **Screen size:** plan for a 1024×768 tablet in landscape (iPad-sized; Daan approved without naming the tablet). Below that, a little scrolling is acceptable.
- **Input is ignored** while "Goed zo!" shows or the timer is paused. Her right answer stays visible in the box during the praise.

## Left to the builder

- Component structure: whether to generalise `LevelMapScreen` or add a `TafelsMapScreen`, and how `PlayScreen` switches between clock and tafels bodies.
- Exact colours, pad layout and sizes, within the existing theme.
- Animations and sounds: reuse the existing `playSound` cues.
