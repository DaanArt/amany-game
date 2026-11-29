import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'
import { gameState, jsonResponse } from './test/fixtures'

afterEach(() => vi.unstubAllGlobals())

test('shows the PIN screen when not logged in, then the hub after a correct PIN', async () => {
  let loggedIn = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/login') {
        loggedIn = JSON.parse(String(init?.body)).pin === '2468'
        return jsonResponse(loggedIn ? 204 : 401)
      }
      return loggedIn ? jsonResponse(200, gameState()) : jsonResponse(401)
    }),
  )
  const user = userEvent.setup()
  render(<App />)

  expect(await screen.findByText('Wat is de geheime code?')).toBeInTheDocument()
  for (const key of ['1', '1', 'OK']) await user.click(screen.getByRole('button', { name: key }))
  expect(await screen.findByText('Oeps, dat is niet goed. Probeer het nog eens!')).toBeInTheDocument()

  for (const key of ['2', '4', '6', '8', 'OK']) await user.click(screen.getByRole('button', { name: key }))
  expect(await screen.findByRole('button', { name: /Klokkijken/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Tafels/ })).toBeDisabled()
})

test('shows a friendly retry screen when the server is unreachable', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
  render(<App />)
  expect(await screen.findByText('Oeps, de schatkist is even niet bereikbaar.')).toBeInTheDocument()
})

test('a level starts when opened over plain http on a LAN address (no crypto.randomUUID)', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, gameState())))
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /Klokkijken/ }))
  await user.click(screen.getAllByRole('button', { name: /Level 1/ })[0])
  expect(await screen.findByText(/Hoe laat is het|Welke klok/)).toBeInTheDocument()
})
