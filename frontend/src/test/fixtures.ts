import { LEVELS } from '../game/catalog'
import type { GameState } from '../lib/api'

export function gameState(overrides: Partial<GameState> = {}): GameState {
  return {
    coins: 0,
    levels: LEVELS.map((lv) => ({
      id: lv.id,
      game: lv.game,
      track: lv.track,
      index: lv.index,
      title: `Level ${lv.index}`,
      time_budget_seconds: 120,
      unlocked: lv.index === 1 && lv.track !== 'mix' && lv.track !== 'missing',
      best_stars: null,
    })),
    figures: [
      { id: 'pip', name: 'Pip de Egel', rarity: 'gewoon', description: 'Een egeltje', emoji: '🦔', image: null, count: 0 },
      { id: 'amira', name: 'Sterrenprinses Amira', rarity: 'legendarisch', description: 'Sterrenlicht', emoji: '🌟', image: null, count: 0 },
    ],
    ...overrides,
  }
}
