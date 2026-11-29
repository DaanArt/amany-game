import { expect, test } from 'vitest'
import { mulberry32 } from '../lib/rng'
import { BASE_ODDS, GOLDEN_ODDS, oddsFor, rollFigure, starsFor } from './chests'

test('one star is the base odds', () => {
  expect(oddsFor('3', 1)).toEqual(BASE_ODDS['3'])
})

test('three stars shift ten points proportionally', () => {
  const o = oddsFor('1-2', 3)
  expect(o.gewoon).toBeCloseTo(65)
  expect(o.zeldzaam).toBeCloseTo(22 + (10 * 22) / 25)
  expect(o.episch).toBeCloseTo(3 + (10 * 3) / 25)
  expect(o.legendarisch).toBe(0)
  expect(o.gewoon + o.zeldzaam + o.episch + o.legendarisch).toBeCloseTo(100)
})

test('rolls respect a zero weight and the distribution', () => {
  const rng = mulberry32(42)
  const rolls = Array.from({ length: 20_000 }, () => rollFigure(BASE_ODDS['1-2'], rng).rarity)
  expect(rolls.filter((r) => r === 'legendarisch')).toHaveLength(0)
  expect(rolls.filter((r) => r === 'gewoon').length / 20_000).toBeCloseTo(0.75, 1)
})

test('the golden chest never gives gewoon', () => {
  const rng = mulberry32(1)
  for (let i = 0; i < 2_000; i++) expect(rollFigure(GOLDEN_ODDS, rng).rarity).not.toBe('gewoon')
})

test('a roll at the very top of the range still picks a weighted rarity', () => {
  expect(rollFigure(BASE_ODDS['1-2'], () => 0.9999999999).rarity).toBe('episch')
})

test.each([
  [60, 3],
  [59.9, 2],
  [30, 2],
  [29.9, 1],
  [0, 1],
])('%s seconds left of 120 gives %s stars', (left, stars) => {
  expect(starsFor(left, 120)).toBe(stars)
})
