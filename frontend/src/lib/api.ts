import type { LevelId } from '../time/questions'

export type Rarity = 'gewoon' | 'zeldzaam' | 'episch' | 'legendarisch'

export type LevelState = {
  id: LevelId
  track: 'analog' | 'digital' | 'mix'
  index: number
  title: string
  time_budget_seconds: number
  unlocked: boolean
  best_stars: number | null
}

export type FigureState = {
  id: string
  name: string
  rarity: Rarity
  description: string
  emoji: string
  image: string | null
  count: number
}

export type GameState = { coins: number; levels: LevelState[]; figures: FigureState[] }
export type ChestResult = { figure_id: string; rarity: Rarity; duplicate: boolean; coins_gained: number }
export type CompleteResult = { stars: number; chest: ChestResult; state: GameState }
export type GoldenResult = { chest: ChestResult; state: GameState }

export class UnauthorizedError extends Error {}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const init: RequestInit = body === undefined
    ? { credentials: 'same-origin' }
    : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'same-origin',
      }
  const response = await fetch(path, init)
  if (response.status === 401) throw new UnauthorizedError('Niet ingelogd')
  if (!response.ok) throw new ApiError(response.status, `Request to ${path} failed with ${response.status}`)
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const login = (pin: string) => request<void>('/api/login', { pin })
export const getState = () => request<GameState>('/api/state')
export const completeLevel = (levelId: LevelId, runId: string, secondsLeft: number) =>
  request<CompleteResult>(`/api/levels/${levelId}/complete`, { run_id: runId, seconds_left: secondsLeft })
export const buyGoldenChest = (requestId: string) => request<GoldenResult>('/api/chests/golden', { request_id: requestId })
