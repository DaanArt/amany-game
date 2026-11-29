import { FIGURES, FIGURES_BY_ID, isUnlocked, LEVELS, LEVELS_BY_ID, type Rarity } from '../game/catalog'
import { DUPLICATE_COINS, GOLDEN_CHEST_PRICE, GOLDEN_ODDS, oddsFor, rollFigure, starsFor } from '../game/chests'
import type { LevelId } from '../time/questions'
import { supabase } from './supabase'

export type { Rarity }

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

type ProgressRow = { level_id: string; best_stars: number }
type OwnedRow = { figure_id: string; count: number }
type ChestRow = { figure_id: string; duplicate: boolean; coins_gained: number; stars: number | null }
type Failure = { error: { message: string } | null; status: number }

/** Turns a Supabase failure into the errors the screens know about. */
function check(result: Failure): void {
  if (!result.error) return
  if (result.status === 401 || result.status === 403) throw new UnauthorizedError('Niet ingelogd')
  throw new ApiError(result.status, result.error.message)
}

async function requireSession(): Promise<void> {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new UnauthorizedError('Niet ingelogd')
}

export function toGameState(coins: number, progress: ProgressRow[], owned: OwnedRow[]): GameState {
  const best = new Map(progress.map((row) => [row.level_id, row.best_stars]))
  const counts = new Map(owned.map((row) => [row.figure_id, row.count]))
  const completed = new Set(best.keys())
  return {
    coins,
    levels: LEVELS.map((lv) => ({
      id: lv.id,
      track: lv.track,
      index: lv.index,
      title: lv.title,
      time_budget_seconds: lv.timeBudgetSeconds,
      unlocked: isUnlocked(lv.id, completed),
      best_stars: best.get(lv.id) ?? null,
    })),
    figures: FIGURES.map((f) => ({ ...f, count: counts.get(f.id) ?? 0 })),
  }
}

/** The PIN is the password of the one player account. */
export async function login(pin: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: import.meta.env.VITE_PLAYER_EMAIL, password: pin })
  if (!error) return
  if (error.status === 400) throw new UnauthorizedError('Verkeerde code')
  throw new ApiError(error.status ?? 0, error.message)
}

export async function getState(): Promise<GameState> {
  await requireSession()
  const [progress, owned, wallet] = await Promise.all([
    supabase.from('level_progress').select('level_id, best_stars'),
    supabase.from('figures_owned').select('figure_id, count'),
    supabase.from('wallet').select('coins').single(),
  ])
  check(progress)
  check(owned)
  check(wallet)
  return toGameState(wallet.data!.coins, progress.data!, owned.data!)
}

type OpenChest = {
  p_request_id: string
  p_figure_id: string
  p_duplicate_coins: number
  p_price?: number
  p_level_id?: string
  p_stars?: number
}

async function openChest(args: OpenChest): Promise<ChestRow> {
  const result = await supabase.rpc('open_chest', args)
  check(result)
  return result.data as ChestRow
}

function chestResult(row: ChestRow): ChestResult {
  return {
    figure_id: row.figure_id,
    rarity: FIGURES_BY_ID.get(row.figure_id)!.rarity,
    duplicate: row.duplicate,
    coins_gained: row.coins_gained,
  }
}

/** Saves a passed level and opens its chest. Retrying with the same runId returns the first chest. */
export async function completeLevel(levelId: LevelId, runId: string, secondsLeft: number): Promise<CompleteResult> {
  const level = LEVELS_BY_ID.get(levelId)
  if (!level) throw new ApiError(404, 'Onbekend level')
  const before = await getState()
  if (!before.levels.find((lv) => lv.id === levelId)!.unlocked) throw new ApiError(409, 'Level is nog op slot')
  if (!(secondsLeft >= 0 && secondsLeft <= level.timeBudgetSeconds)) throw new ApiError(422, 'Ongeldige tijd')

  const stars = starsFor(secondsLeft, level.timeBudgetSeconds)
  const figure = rollFigure(oddsFor(level.oddsTier, stars), Math.random)
  const row = await openChest({
    p_request_id: `level:${runId}`,
    p_figure_id: figure.id,
    p_duplicate_coins: DUPLICATE_COINS[figure.rarity],
    p_level_id: levelId,
    p_stars: stars,
  })
  return { stars: row.stars ?? stars, chest: chestResult(row), state: await getState() }
}

/** Buys a golden chest. Retrying with the same requestId never charges twice. */
export async function buyGoldenChest(requestId: string): Promise<GoldenResult> {
  await requireSession()
  const figure = rollFigure(GOLDEN_ODDS, Math.random)
  const row = await openChest({
    p_request_id: `golden:${requestId}`,
    p_figure_id: figure.id,
    p_duplicate_coins: DUPLICATE_COINS[figure.rarity],
    p_price: GOLDEN_CHEST_PRICE,
  })
  return { chest: chestResult(row), state: await getState() }
}
