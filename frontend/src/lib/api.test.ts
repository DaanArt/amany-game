import { expect, test } from 'vitest'
import { toGameState } from './api'

test('a fresh game has three open levels, no figures and no coins', () => {
  const state = toGameState(0, [], [])
  expect(state.coins).toBe(0)
  expect(state.levels.filter((lv) => lv.unlocked).map((lv) => lv.id)).toEqual(['time.analog.1', 'time.digital.1', 'tafels.plain.1'])
  expect(state.levels.every((lv) => lv.best_stars === null)).toBe(true)
  expect(state.levels.find((lv) => lv.id === 'tafels.plain.1')).toMatchObject({ game: 'tafels', track: 'plain', title: 'Tafel van 1' })
  expect(state.figures).toHaveLength(24)
  expect(state.figures.every((f) => f.count === 0)).toBe(true)
})

test('saved rows fill in stars, unlocks, counts and coins', () => {
  const state = toGameState(
    7,
    [
      { level_id: 'time.analog.1', best_stars: 3 },
      { level_id: 'time.analog.2', best_stars: 1 },
    ],
    [{ figure_id: 'zina', count: 2 }],
  )
  expect(state.coins).toBe(7)
  const analog = state.levels.filter((lv) => lv.game === 'time' && lv.track === 'analog')
  expect(analog.map((lv) => [lv.best_stars, lv.unlocked])).toEqual([
    [3, true],
    [1, true],
    [null, true],
    [null, false],
    [null, false],
  ])
  expect(state.levels.find((lv) => lv.id === 'time.analog.3')).toMatchObject({ title: 'Kwartieren', time_budget_seconds: 180 })
  expect(state.figures.find((f) => f.id === 'zina')).toMatchObject({ name: 'Zina de Woestijnvos', rarity: 'gewoon', count: 2 })
})
