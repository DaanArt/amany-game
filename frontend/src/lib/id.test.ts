import { afterEach, expect, test, vi } from 'vitest'
import { newId } from './id'

afterEach(() => vi.unstubAllGlobals())

test('works on plain http, where browsers hide crypto.randomUUID', () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  const ids = new Set(Array.from({ length: 100 }, newId))
  expect(ids.size).toBe(100)
  for (const id of ids) expect(id).toMatch(/^[0-9a-f]{32}$/)
})
