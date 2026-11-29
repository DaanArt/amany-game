import { describe, expect, test } from 'vitest'
import { mulberry32 } from '../lib/rng'
import { formatDigital, sameOnDial, type Time } from './dutchTime'
import { TIME_LEVEL_IDS, generateLevel, mistakeVariants, type TimeLevelId, type Question } from './questions'
import { SITUATIONS } from './situations'

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const FIVES = [5, 10, 20, 25, 35, 40, 50, 55]
const ANY = range(0, 59).filter((m) => m % 5 !== 0)
const FIVE_STEPS = range(0, 11).map((i) => i * 5)

const POOLS: Record<Exclude<TimeLevelId, 'time.mix.3'>, { hours: number[]; minutes: number[] }> = {
  'time.analog.1': { hours: range(1, 12), minutes: [0] },
  'time.analog.2': { hours: range(1, 12), minutes: [30] },
  'time.analog.3': { hours: range(1, 12), minutes: [15, 45] },
  'time.analog.4': { hours: range(1, 12), minutes: FIVES },
  'time.analog.5': { hours: range(1, 12), minutes: ANY },
  'time.digital.1': { hours: range(1, 12), minutes: [0] },
  'time.digital.2': { hours: [...range(13, 23), 0], minutes: [0] },
  'time.digital.3': { hours: range(0, 23), minutes: [15, 30, 45] },
  'time.digital.4': { hours: range(0, 23), minutes: FIVES },
  'time.digital.5': { hours: range(0, 23), minutes: ANY },
  'time.mix.1': { hours: range(0, 23), minutes: [0, 15, 30, 45] },
  'time.mix.2': { hours: range(0, 23), minutes: FIVE_STEPS },
}

function inPool(id: TimeLevelId, t: Time): boolean {
  if (id === 'time.mix.3') {
    return t.minute % 5 === 0 && SITUATIONS.some((s) => t.hour >= s.fromHour && t.hour <= s.toHour)
  }
  const pool = POOLS[id]
  return pool.hours.includes(t.hour) && pool.minutes.includes(t.minute)
}

function optionsDistinct(id: TimeLevelId, q: Question): boolean {
  if (q.kind !== 'choose') return true
  const first = q.options[0]
  const exact = first.analog
    ? false
    : first.digital
      ? id !== 'time.digital.1'
      : (first.label ?? '').includes("'s ")
  for (let i = 0; i < q.options.length; i++) {
    for (let j = i + 1; j < q.options.length; j++) {
      const a = q.options[i].time
      const b = q.options[j].time
      if (exact ? formatDigital(a) === formatDigital(b) : sameOnDial(a, b)) return false
    }
  }
  return true
}

const targetOf = (q: Question) => q.target

describe.each(TIME_LEVEL_IDS)('%s', (id) => {
  test('invariants over 200 seeded levels', () => {
    for (let seed = 0; seed < 200; seed++) {
      const qs = generateLevel(id, mulberry32(seed))
      expect(qs).toHaveLength(10)
      expect(new Set(qs.map((q) => formatDigital(targetOf(q)))).size).toBe(10)
      for (const q of qs) {
        expect(inPool(id, q.target), `${formatDigital(q.target)} in pool`).toBe(true)
        expect(q.prompt.length).toBeGreaterThan(0)
        if (q.kind === 'choose') {
          expect(q.options).toHaveLength(4)
          expect(q.options[q.correctIndex].time).toEqual(q.target)
          expect(optionsDistinct(id, q)).toBe(true)
        }
      }
    }
  })
})

test('digital.2+ spoken labels carry a day part; digital.1 and analog never do', () => {
  for (const id of TIME_LEVEL_IDS) {
    for (let seed = 0; seed < 50; seed++) {
      for (const q of generateLevel(id, mulberry32(seed))) {
        if (q.kind !== 'choose') continue
        for (const o of q.options) {
          if (o.label === undefined) continue
          const hasDayPart = o.label.includes("'s ")
          expect(hasDayPart).toBe(id.startsWith('time.digital.') && id !== 'time.digital.1')
        }
      }
    }
  }
})

test('mistakeVariants(3:30) contains the classic mistakes', () => {
  const v = mistakeVariants({ hour: 3, minute: 30 }).map(formatDigital)
  expect(v).toEqual(expect.arrayContaining(['02:30', '04:30', '15:30', '06:15']))
  expect(v).not.toContain('03:30')
})

test('mistakeVariants mirrors kwart over and kwart voor', () => {
  expect(mistakeVariants({ hour: 3, minute: 15 }).map(formatDigital)).toContain('03:45')
})

test('mix.2 is all set questions with step 5', () => {
  const qs = generateLevel('time.mix.2', mulberry32(3))
  expect(qs.every((q) => q.kind === 'set' && q.step === 5)).toBe(true)
})

test('mix.3 prompts are situations with a spoken day part', () => {
  for (const q of generateLevel('time.mix.3', mulberry32(9))) {
    expect(q.prompt).toMatch(/'s (ochtends|middags|avonds|nachts)\. Welke tijd is dat\?$/)
  }
})
