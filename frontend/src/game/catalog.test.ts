import { expect, test } from 'vitest'
import { TIME_LEVEL_IDS } from '../time/questions'
import { FIGURES, FIGURES_BY_ID, isUnlocked, LEVELS, LEVELS_BY_ID, type LevelId } from './catalog'

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const level = (id: LevelId) => LEVELS_BY_ID.get(id)!

test('the clock levels, then the tafels levels per column', () => {
  expect(LEVELS.map((lv) => lv.id)).toEqual([
    ...TIME_LEVEL_IDS,
    ...range(1, 12).map((n) => `tafels.plain.${n}`),
    ...range(1, 12).map((n) => `tafels.missing.${n}`),
    ...range(2, 12).map((n) => `tafels.mix.${n}`),
  ])
  expect(LEVELS).toHaveLength(48)
})

test('every level knows its game and track', () => {
  expect(LEVELS.filter((lv) => lv.game === 'time').map((lv) => lv.id)).toEqual([...TIME_LEVEL_IDS])
  expect(level('time.mix.2')).toMatchObject({ game: 'time', track: 'mix', index: 2, title: 'Zet de klok' })
  expect(level('tafels.plain.8')).toMatchObject({ game: 'tafels', track: 'plain', index: 8, title: 'Tafel van 8' })
  expect(level('tafels.missing.8')).toMatchObject({ game: 'tafels', track: 'missing', index: 8, title: '? × 8' })
  expect(level('tafels.mix.8')).toMatchObject({ game: 'tafels', track: 'mix', index: 8, title: 'Mix 1 t/m 8' })
})

test('odds tiers', () => {
  const tier = (id: LevelId) => level(id).oddsTier
  expect([tier('time.analog.1'), tier('time.digital.2')]).toEqual(['1-2', '1-2'])
  expect([tier('time.analog.3'), tier('time.mix.1')]).toEqual(['3', '3'])
  expect([tier('time.digital.4'), tier('time.mix.2')]).toEqual(['4', '4'])
  expect([tier('time.analog.5'), tier('time.mix.3')]).toEqual(['5', '5'])
  expect([tier('tafels.plain.3'), tier('tafels.plain.4'), tier('tafels.plain.7'), tier('tafels.plain.10')]).toEqual(['1-2', '3', '4', '5'])
  expect([tier('tafels.missing.3'), tier('tafels.missing.4'), tier('tafels.missing.7'), tier('tafels.missing.12')]).toEqual(['3', '4', '5', '5'])
  expect([tier('tafels.mix.2'), tier('tafels.mix.6'), tier('tafels.mix.9')]).toEqual(['3', '4', '5'])
})

test('every level gives 3 minutes', () => {
  expect(LEVELS.every((lv) => lv.timeBudgetSeconds === 180)).toBe(true)
})

test('clock unlock rules', () => {
  expect(isUnlocked('time.analog.1', new Set())).toBe(true)
  expect(isUnlocked('time.digital.1', new Set())).toBe(true)
  expect(isUnlocked('time.analog.2', new Set())).toBe(false)
  expect(isUnlocked('time.analog.2', new Set(['time.analog.1']))).toBe(true)
  expect(isUnlocked('time.mix.1', new Set(['time.analog.3', 'time.analog.2', 'time.analog.1']))).toBe(false)
  expect(isUnlocked('time.mix.1', new Set(['time.analog.3', 'time.digital.3']))).toBe(true)
  expect(isUnlocked('time.mix.2', new Set(['time.mix.1']))).toBe(true)
})

test('tafels unlock rules', () => {
  const open = (id: LevelId, ...done: string[]) => isUnlocked(id, new Set(done))
  expect(open('tafels.plain.1')).toBe(true)
  expect(open('tafels.plain.2')).toBe(false)
  expect(open('tafels.plain.2', 'tafels.plain.1')).toBe(true)
  expect(open('tafels.missing.1')).toBe(false)
  expect(open('tafels.missing.1', 'tafels.plain.1')).toBe(true)
  expect(open('tafels.missing.2', 'tafels.plain.2')).toBe(false)
  expect(open('tafels.missing.2', 'tafels.plain.2', 'tafels.missing.1')).toBe(true)
  expect(open('tafels.mix.2')).toBe(false)
  expect(open('tafels.mix.2', 'tafels.missing.2')).toBe(true)
  expect(open('tafels.mix.3', 'tafels.missing.3')).toBe(false)
  expect(open('tafels.mix.3', 'tafels.missing.3', 'tafels.mix.2')).toBe(true)
})

test('a level never opens from the other game', () => {
  expect(isUnlocked('tafels.mix.3', new Set(['tafels.missing.3', 'time.mix.2']))).toBe(false)
  expect(isUnlocked('time.mix.2', new Set(['tafels.mix.1']))).toBe(false)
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
