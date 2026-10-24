import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, completeLevel, getState, login, UnauthorizedError } from './api'

function mockFetch(status: number, body: unknown = {}) {
  const fn = vi.fn(async () => new Response(status === 204 ? null : JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => vi.unstubAllGlobals())

test('401 raises UnauthorizedError', async () => {
  mockFetch(401, { detail: 'Niet ingelogd' })
  await expect(getState()).rejects.toBeInstanceOf(UnauthorizedError)
})

test('other errors raise ApiError with status', async () => {
  mockFetch(409, { detail: 'Level is nog op slot' })
  const error = await completeLevel('time.analog.2', 'r1', 10).catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).status).toBe(409)
})

test('completeLevel posts run_id and seconds_left', async () => {
  const fetch = mockFetch(200, { stars: 3 })
  await completeLevel('time.analog.1', 'run-7', 61.5)
  expect(fetch).toHaveBeenCalledWith('/api/levels/time.analog.1/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ run_id: 'run-7', seconds_left: 61.5 }),
    credentials: 'same-origin',
  })
})

test('login resolves on 204 and rejects a wrong PIN', async () => {
  mockFetch(204)
  await expect(login('2468')).resolves.toBeUndefined()
  mockFetch(401)
  await expect(login('0000')).rejects.toBeInstanceOf(UnauthorizedError)
})
