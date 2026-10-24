import type { GameState } from '../lib/api'
import { ALL_LEVEL_IDS } from '../time/questions'

export function gameState(overrides: Partial<GameState> = {}): GameState {
  return {
    coins: 0,
    levels: ALL_LEVEL_IDS.map((id) => {
      const [, track, index] = id.split('.')
      return {
        id,
        track: track as 'analog' | 'digital' | 'mix',
        index: Number(index),
        title: `Level ${index}`,
        time_budget_seconds: 120,
        unlocked: index === '1' && track !== 'mix',
        best_stars: null,
      }
    }),
    figures: [
      { id: 'pip', name: 'Pip de Egel', rarity: 'gewoon', description: 'Een egeltje', emoji: '🦔', image: null, count: 0 },
      { id: 'amira', name: 'Sterrenprinses Amira', rarity: 'legendarisch', description: 'Sterrenlicht', emoji: '🌟', image: null, count: 0 },
    ],
    ...overrides,
  }
}

export function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), { status })
}
