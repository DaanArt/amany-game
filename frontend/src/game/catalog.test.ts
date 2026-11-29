import { expect, test } from 'vitest'
import { ALL_LEVEL_IDS } from '../time/questions'
import { FIGURES, FIGURES_BY_ID, isUnlocked, LEVELS, LEVELS_BY_ID } from './catalog'

test('thirteen levels in track order, matching the question generator', () => {
  expect(LEVELS.map((lv) => lv.id)).toEqual([...ALL_LEVEL_IDS])
})

test('odds tiers', () => {
  const tier = (id: string) => LEVELS.find((lv) => lv.id === id)!.oddsTier
  expect([tier('time.analog.1'), tier('time.digital.2')]).toEqual(['1-2', '1-2'])
  expect([tier('time.analog.3'), tier('time.mix.1')]).toEqual(['3', '3'])
  expect([tier('time.digital.4'), tier('time.mix.2')]).toEqual(['4', '4'])
  expect([tier('time.analog.5'), tier('time.mix.3')]).toEqual(['5', '5'])
})

test('time budgets', () => {
  expect(LEVELS.map((lv) => lv.timeBudgetSeconds)).toEqual([120, 120, 110, 100, 100, 120, 120, 110, 100, 100, 110, 120, 100])
  expect(LEVELS_BY_ID.get('time.mix.2')).toMatchObject({ track: 'mix', index: 2, title: 'Zet de klok' })
})

test('unlock rules', () => {
  expect(isUnlocked('time.analog.1', new Set())).toBe(true)
  expect(isUnlocked('time.digital.1', new Set())).toBe(true)
  expect(isUnlocked('time.analog.2', new Set())).toBe(false)
  expect(isUnlocked('time.analog.2', new Set(['time.analog.1']))).toBe(true)
  expect(isUnlocked('time.mix.1', new Set(['time.analog.3', 'time.analog.2', 'time.analog.1']))).toBe(false)
  expect(isUnlocked('time.mix.1', new Set(['time.analog.3', 'time.digital.3']))).toBe(true)
  expect(isUnlocked('time.mix.2', new Set(['time.mix.1']))).toBe(true)
})

test('figure counts per rarity', () => {
  const count = (rarity: string) => FIGURES.filter((f) => f.rarity === rarity).length
  expect([count('gewoon'), count('zeldzaam'), count('episch'), count('legendarisch')]).toEqual([10, 7, 4, 3])
  expect(FIGURES_BY_ID.size).toBe(24)
})

test('arabic names present', () => {
  const names = new Set(FIGURES.map((f) => f.name))
  for (const name of [
    'Yusuf de Bakkerbeer',
    'Zina de Woestijnvos',
    'Samira de Schildpad',
    'Karim de Kameel',
    'Prinses Yasmina',
    'Zeemeermin Nour',
    'Feeënkoningin Layla',
    'Sterrenprinses Amira',
  ]) {
    expect(names).toContain(name)
  }
})
