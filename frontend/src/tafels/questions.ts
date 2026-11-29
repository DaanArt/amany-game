import type { TafelsLevelId } from '../game/catalog'
import { pick, shuffle, type Rng } from '../lib/rng'
import { QUESTIONS_PER_LEVEL } from '../time/questions'

/** "a × table = ?" (plain) or "? × table = a·table" (missing). The table is always on the right. */
export type TafelQuestion = {
  kind: 'tafel'
  type: 'plain' | 'missing'
  a: number
  table: number
  answer: number
  prompt: 'Hoeveel is het?' | 'Welk getal mist?'
}

type Fact = { a: number; table: number }

const FACTORS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
// In a mix the newest table must not drown among the easier ones.
const NEWEST_TABLE_MIN = 3

function question(type: TafelQuestion['type'], { a, table }: Fact): TafelQuestion {
  return type === 'plain'
    ? { kind: 'tafel', type, a, table, answer: a * table, prompt: 'Hoeveel is het?' }
    : { kind: 'tafel', type, a, table, answer: a, prompt: 'Welk getal mist?' }
}

/** Distinct facts; "3 × 8" and "8 × 3" count as the same pair. */
function mixFacts(n: number, rng: Rng): Fact[] {
  const tables = Array.from({ length: n }, (_, i) => i + 1)
  const used = new Set<string>()
  const facts: Fact[] = []
  const tryAdd = (table: number) => {
    const a = pick(rng, FACTORS)
    const key = `${Math.min(a, table)}×${Math.max(a, table)}`
    if (used.has(key)) return
    used.add(key)
    facts.push({ a, table })
  }
  while (facts.length < NEWEST_TABLE_MIN) tryAdd(n)
  while (facts.length < QUESTIONS_PER_LEVEL) tryAdd(pick(rng, tables))
  return shuffle(rng, facts)
}

export function generateTafelsLevel(id: TafelsLevelId, rng: Rng): TafelQuestion[] {
  const [, track, index] = id.split('.')
  const n = Number(index)
  if (track === 'mix') {
    const half = QUESTIONS_PER_LEVEL / 2
    const types = shuffle(rng, [...Array<'plain'>(half).fill('plain'), ...Array<'missing'>(half).fill('missing')])
    return mixFacts(n, rng).map((fact, i) => question(types[i], fact))
  }
  return shuffle(rng, FACTORS).map((a) => question(track as TafelQuestion['type'], { a, table: n }))
}
