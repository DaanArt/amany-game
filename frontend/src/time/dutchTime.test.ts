import { describe, expect, test } from 'vitest'
import { dayPart, formatDigital, sameOnDial, spokenTime } from './dutchTime'

const cases: [number, number, string][] = [
  [3, 0, 'drie uur'],
  [3, 1, 'één over drie'],
  [3, 5, 'vijf over drie'],
  [3, 7, 'zeven over drie'],
  [3, 15, 'kwart over drie'],
  [3, 20, 'tien voor half vier'],
  [3, 22, 'acht voor half vier'],
  [3, 30, 'half vier'],
  [3, 38, 'acht over half vier'],
  [3, 40, 'tien over half vier'],
  [3, 45, 'kwart voor vier'],
  [3, 50, 'tien voor vier'],
  [3, 53, 'zeven voor vier'],
  [12, 30, 'half één'],
  [0, 0, 'twaalf uur'],
  [11, 45, 'kwart voor twaalf'],
  [12, 45, 'kwart voor één'],
  [14, 40, 'tien over half drie'],
  [17, 42, 'twaalf over half zes'],
  [15, 40, 'tien over half vier'],
]

test.each(cases)('%i:%i → %s', (hour, minute, expected) => {
  expect(spokenTime({ hour, minute })).toBe(expected)
})

const dayCases: [number, number, string][] = [
  [15, 0, "drie uur 's middags"],
  [0, 0, "twaalf uur 's nachts"],
  [12, 0, "twaalf uur 's middags"],
  [5, 59, "één voor zes 's nachts"],
  [6, 0, "zes uur 's ochtends"],
  [11, 59, "één voor twaalf 's ochtends"],
  [18, 0, "zes uur 's avonds"],
  [23, 45, "kwart voor twaalf 's avonds"],
  [20, 15, "kwart over acht 's avonds"],
]

test.each(dayCases)('%i:%i with day part → %s', (hour, minute, expected) => {
  expect(spokenTime({ hour, minute }, { withDayPart: true })).toBe(expected)
})

describe('every minute of the day', () => {
  const allTimes = Array.from({ length: 1440 }, (_, i) => ({ hour: Math.floor(i / 60), minute: i % 60 }))

  test('is unique with day part', () => {
    expect(new Set(allTimes.map((t) => spokenTime(t, { withDayPart: true }))).size).toBe(1440)
  })

  test('reads the same at h and h+12, and 720 phrases are unique', () => {
    const firstHalf = allTimes.slice(0, 720)
    for (const t of firstHalf) expect(spokenTime({ ...t, hour: t.hour + 12 })).toBe(spokenTime(t))
    expect(new Set(firstHalf.map((t) => spokenTime(t))).size).toBe(720)
  })

  test("says 'uur' only on the whole hour and never uses tens words", () => {
    for (const t of allTimes) {
      const s = spokenTime(t)
      expect(s.endsWith(' uur')).toBe(t.minute === 0)
      expect(s).not.toMatch(/vijftien|twintig|dertig|veertig|vijftig/)
    }
  })
})

test('dayPart boundaries', () => {
  expect([0, 5, 6, 11, 12, 17, 18, 23].map(dayPart)).toEqual([
    "'s nachts",
    "'s nachts",
    "'s ochtends",
    "'s ochtends",
    "'s middags",
    "'s middags",
    "'s avonds",
    "'s avonds",
  ])
})

test('formatDigital pads', () => {
  expect(formatDigital({ hour: 3, minute: 5 })).toBe('03:05')
  expect(formatDigital({ hour: 15, minute: 30 })).toBe('15:30')
})

test('sameOnDial ignores am/pm', () => {
  expect(sameOnDial({ hour: 3, minute: 15 }, { hour: 15, minute: 15 })).toBe(true)
  expect(sameOnDial({ hour: 3, minute: 15 }, { hour: 4, minute: 15 })).toBe(false)
})
