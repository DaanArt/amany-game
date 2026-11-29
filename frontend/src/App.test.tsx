import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'
import { getState, login, UnauthorizedError } from './lib/api'
import { gameState } from './test/fixtures'

vi.mock('./lib/api', async (importOriginal) => ({ ...(await importOriginal()), getState: vi.fn(), login: vi.fn() }))

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

test('shows the PIN screen when not logged in, then the hub after a correct PIN', async () => {
  let loggedIn = false
  vi.mocked(login).mockImplementation(async (pin) => {
    loggedIn = pin === '2468'
    if (!loggedIn) throw new UnauthorizedError('Verkeerde code')
  })
  vi.mocked(getState).mockImplementation(async () => {
    if (!loggedIn) throw new UnauthorizedError('Niet ingelogd')
    return gameState()
  })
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
  vi.mocked(getState).mockRejectedValue(new TypeError('Failed to fetch'))
  render(<App />)
  expect(await screen.findByText('Oeps, de schatkist is even niet bereikbaar.')).toBeInTheDocument()
})

test('a level starts when opened over plain http on a LAN address (no crypto.randomUUID)', async () => {
  vi.mocked(getState).mockResolvedValue(gameState())
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /Klokkijken/ }))
  await user.click(screen.getAllByRole('button', { name: /Level 1/ })[0])
  expect(await screen.findByText(/Hoe laat is het|Welke klok/)).toBeInTheDocument()
})
