/// <reference types="node" />
// The real api against a LOCAL Supabase (never the live game).
// Run: npx supabase start, write .env.test (see README), npm run test:integration
import { createClient } from '@supabase/supabase-js'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { ApiError, buyGoldenChest, completeLevel, getState, login, UnauthorizedError } from './api'
import { supabase } from './supabase'

process.loadEnvFile('.env.test')
const url = import.meta.env.VITE_SUPABASE_URL
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error(`Refusing to run against ${url}: local Supabase only`)

const PIN = '246810'
const admin = createClient(url, process.env.SUPABASE_LOCAL_SERVICE_KEY!, { auth: { persistSession: false } })
const stranger = createClient(url, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })

async function setCoins(coins: number) {
  await admin.from('wallet').update({ coins }).eq('id', 1).throwOnError()
}

beforeAll(async () => {
  const { error } = await admin.auth.admin.createUser({ email: import.meta.env.VITE_PLAYER_EMAIL, password: PIN, email_confirm: true })
  if (error && error.code !== 'email_exists') throw error
})

beforeEach(async () => {
  for (const [table, key] of [['level_progress', 'level_id'], ['figures_owned', 'figure_id'], ['processed_requests', 'request_id']]) {
    await admin.from(table).delete().neq(key, '').throwOnError()
  }
  await setCoins(0)
  await supabase.auth.signOut()
  await login(PIN)
})

test('signed out, the game asks for the PIN; a wrong PIN is refused', async () => {
  await supabase.auth.signOut()
  await expect(getState()).rejects.toBeInstanceOf(UnauthorizedError)
  await expect(login('000000')).rejects.toBeInstanceOf(UnauthorizedError)
})

test('strangers can read nothing and open no chests', async () => {
  for (const table of ['level_progress', 'figures_owned', 'wallet', 'processed_requests']) {
    const { data, error } = await stranger.from(table).select('*')
    expect(error !== null || data!.length === 0, table).toBe(true)
  }
  const { error } = await stranger.rpc('open_chest', { p_request_id: 'x', p_figure_id: 'pip', p_duplicate_coins: 1 })
  expect(error).not.toBeNull()
})

test('the player cannot write the tables directly', async () => {
  const { error } = await supabase.from('wallet').update({ coins: 999 }).eq('id', 1)
  expect(error).not.toBeNull()
  expect((await getState()).coins).toBe(0)
})

test('passing a level saves stars, unlocks the next one and grants a figure', async () => {
  const result = await completeLevel('time.analog.1', 'run-1', 100)
  expect(result.stars).toBe(3)
  expect(result.chest.duplicate).toBe(false)
  const analog1 = result.state.levels.find((lv) => lv.id === 'time.analog.1')!
  expect(analog1.best_stars).toBe(3)
  expect(result.state.levels.find((lv) => lv.id === 'time.analog.2')!.unlocked).toBe(true)
  expect(result.state.figures.find((f) => f.id === result.chest.figure_id)!.count).toBe(1)
})

test('retrying a run returns the first chest and grants nothing more', async () => {
  const first = await completeLevel('time.analog.1', 'run-2', 100)
  const again = await completeLevel('time.analog.1', 'run-2', 100)
  expect(again.chest).toEqual(first.chest)
  expect(again.state).toEqual(first.state)
})

test('a slower run never lowers the best stars', async () => {
  await completeLevel('time.analog.1', 'fast', 100)
  const slow = await completeLevel('time.analog.1', 'slow', 5)
  expect(slow.stars).toBe(1)
  expect(slow.state.levels.find((lv) => lv.id === 'time.analog.1')!.best_stars).toBe(3)
})

test('a locked level is refused', async () => {
  const error = await completeLevel('time.analog.2', 'run-3', 100).catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).status).toBe(409)
})

test('the golden chest needs 15 coins and charges once per request', async () => {
  const poor = await buyGoldenChest('buy-0').catch((e: unknown) => e)
  expect((poor as ApiError).status).toBe(402)

  await setCoins(20)
  const bought = await buyGoldenChest('buy-1')
  expect(bought.chest.rarity).not.toBe('gewoon')
  expect(bought.state.coins).toBe(5)
  expect((await buyGoldenChest('buy-1')).state.coins).toBe(5)
})

test('a duplicate figure pays coins', async () => {
  const open = (id: string) => supabase.rpc('open_chest', { p_request_id: id, p_figure_id: 'zina', p_duplicate_coins: 1 })
  expect((await open('a')).data).toMatchObject({ duplicate: false, coins_gained: 0 })
  expect((await open('b')).data).toMatchObject({ duplicate: true, coins_gained: 1 })
  const state = await getState()
  expect(state.coins).toBe(1)
  expect(state.figures.find((f) => f.id === 'zina')!.count).toBe(2)
})

test('two simultaneous openings of one request grant one figure', async () => {
  const open = () => supabase.rpc('open_chest', { p_request_id: 'same', p_figure_id: 'pip', p_duplicate_coins: 1 })
  const results = await Promise.all([open(), open()])
  expect(results.map((r) => r.error)).toEqual([null, null])
  expect((await getState()).figures.find((f) => f.id === 'pip')!.count).toBe(1)
})

test('impossible chests are refused', async () => {
  const { status } = await supabase.rpc('open_chest', { p_request_id: 'bad', p_figure_id: 'pip', p_duplicate_coins: 1, p_level_id: 'time.analog.1', p_stars: 4 })
  expect(status).toBe(422)
})
