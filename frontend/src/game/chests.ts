import { pick, type Rng } from '../lib/rng'
import { FIGURES, RARITIES, type Figure, type OddsTier, type Rarity } from './catalog'

export type Odds = Record<Rarity, number>

export const BASE_ODDS: Record<OddsTier, Odds> = {
  '1-2': { gewoon: 75, zeldzaam: 22, episch: 3, legendarisch: 0 },
  '3': { gewoon: 60, zeldzaam: 30, episch: 9, legendarisch: 1 },
  '4': { gewoon: 45, zeldzaam: 35, episch: 16, legendarisch: 4 },
  '5': { gewoon: 30, zeldzaam: 38, episch: 24, legendarisch: 8 },
}

export const GOLDEN_ODDS: Odds = { gewoon: 0, zeldzaam: 70, episch: 22, legendarisch: 8 }
export const GOLDEN_CHEST_PRICE = 15

export const DUPLICATE_COINS: Record<Rarity, number> = { gewoon: 1, zeldzaam: 3, episch: 8, legendarisch: 20 }

// Percentage points moved from "gewoon" to the higher tiers per star above one.
const SHIFT_PER_EXTRA_STAR = 5

export function oddsFor(tier: OddsTier, stars: number): Odds {
  const base = BASE_ODDS[tier]
  const shift = SHIFT_PER_EXTRA_STAR * (stars - 1)
  if (shift <= 0) return { ...base }
  const higherTotal = base.zeldzaam + base.episch + base.legendarisch
  const share = (r: Rarity) => base[r] + (shift * base[r]) / higherTotal
  return { gewoon: base.gewoon - shift, zeldzaam: share('zeldzaam'), episch: share('episch'), legendarisch: share('legendarisch') }
}

export function rollFigure(odds: Odds, rng: Rng): Figure {
  const weighted = RARITIES.filter((r) => odds[r] > 0)
  let x = rng() * weighted.reduce((sum, r) => sum + odds[r], 0)
  // Falls back to the last weighted rarity when rounding leaves x at exactly 0.
  const rarity = weighted.find((r) => (x -= odds[r]) < 0) ?? weighted[weighted.length - 1]
  return pick(rng, FIGURES.filter((f) => f.rarity === rarity))
}

export function starsFor(secondsLeft: number, budget: number): number {
  const fraction = secondsLeft / budget
  if (fraction >= 0.5) return 3
  if (fraction >= 0.25) return 2
  return 1
}
