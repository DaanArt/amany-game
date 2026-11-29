import { describe, expect, test } from 'vitest'
import { LEVELS, type TafelsLevelId } from '../game/catalog'
import { mulberry32 } from '../lib/rng'
import { generateTafelsLevel, type TafelQuestion } from './questions'

const TAFELS_IDS = LEVELS.filter((lv) => lv.game === 'tafels').map((lv) => lv.id as TafelsLevelId)
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)
const ONE_TO_TEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

const levelsFor = (id: TafelsLevelId) => SEEDS.map((seed) => generateTafelsLevel(id, mulberry32(seed)))
const tableOf = (id: TafelsLevelId) => Number(id.split('.')[2])
const pair = (q: TafelQuestion) => [q.a, q.table].sort((x, y) => x - y).join('×')

describe.each(TAFELS_IDS)('%s', (id) => {
  const n = tableOf(id)

  test('ten correct questions from the right tables', () => {
    for (const questions of levelsFor(id)) {
      expect(questions).toHaveLength(10)
      for (const q of questions) {
        expect(q.kind).toBe('tafel')
        expect(ONE_TO_TEN).toContain(q.a)
        expect(q.table).toBeGreaterThanOrEqual(1)
        expect(q.table).toBeLessThanOrEqual(n)
        expect(q.answer).toBe(q.type === 'plain' ? q.a * q.table : q.a)
        expect(q.prompt).toBe(q.type === 'plain' ? 'Hoeveel is het?' : 'Welk getal mist?')
      }
    }
  })
})

describe.each(TAFELS_IDS.filter((id) => !id.startsWith('tafels.mix')))('%s', (id) => {
  const n = tableOf(id)
  const type = id.startsWith('tafels.plain') ? 'plain' : 'missing'

  test('every factor of the table once, shuffled', () => {
    const levels = levelsFor(id)
    for (const questions of levels) {
      expect(questions.every((q) => q.type === type && q.table === n)).toBe(true)
      expect(questions.map((q) => q.a).sort((x, y) => x - y)).toEqual(ONE_TO_TEN)
    }
    expect(levels.some((questions) => questions.map((q) => q.a).join() !== ONE_TO_TEN.join())).toBe(true)
  })
})

describe.each(TAFELS_IDS.filter((id) => id.startsWith('tafels.mix')))('%s', (id) => {
  const n = tableOf(id)

  test('five of each kind, the newest table at least three times, no pair twice', () => {
    for (const questions of levelsFor(id)) {
      expect(questions.filter((q) => q.type === 'plain')).toHaveLength(5)
      expect(questions.filter((q) => q.type === 'missing')).toHaveLength(5)
      expect(questions.filter((q) => q.table === n).length).toBeGreaterThanOrEqual(3)
      expect(new Set(questions.map(pair)).size).toBe(10)
    }
  })
})

test('a mix uses older tables too', () => {
  const tables = new Set(levelsFor('tafels.mix.12').flat().map((q) => q.table))
  expect(tables.size).toBe(12)
})
