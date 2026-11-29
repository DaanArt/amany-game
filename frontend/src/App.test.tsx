import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'
import { completeLevel, getState, login, toGameState, UnauthorizedError } from './lib/api'
import { generateTafelsLevel, type TafelQuestion } from './tafels/questions'
import { gameState } from './test/fixtures'

vi.mock('./lib/api', async (importOriginal) => ({
  ...(await importOriginal()),
  getState: vi.fn(),
  login: vi.fn(),
  completeLevel: vi.fn(),
}))
vi.mock('./tafels/questions', async (importOriginal) => ({ ...(await importOriginal()), generateTafelsLevel: vi.fn() }))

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
  expect(screen.getByRole('button', { name: /Tafels/ })).toBeEnabled()
  expect(screen.getByRole('button', { name: /Rekenen/ })).toBeDisabled()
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

const threeTimesEight: TafelQuestion = { kind: 'tafel', type: 'plain', a: 3, table: 8, answer: 24, prompt: 'Hoeveel is het?' }

async function openTafelVan1() {
  vi.mocked(getState).mockResolvedValue(toGameState(0, [], []))
  vi.mocked(generateTafelsLevel).mockReturnValue(Array(10).fill(threeTimesEight))
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /Tafels/ }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tafels')
  await user.click(screen.getByRole('button', { name: 'Tafel van 1☆☆☆' }))
  expect(await screen.findByText('Hoeveel is het?')).toBeInTheDocument()
  return user
}

test('quitting a tafels level returns to the tafels map', async () => {
  const user = await openTafelVan1()
  await user.click(screen.getByRole('button', { name: 'Stoppen' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tafels')
})

test('after a tafels chest she lands on the tafels map', async () => {
  const user = await openTafelVan1()
  const state = toGameState(0, [{ level_id: 'tafels.plain.1', best_stars: 3 }], [{ figure_id: 'pip', count: 1 }])
  vi.mocked(completeLevel).mockResolvedValue({
    stars: 3,
    chest: { figure_id: 'pip', rarity: 'gewoon', duplicate: false, coins_gained: 0 },
    state,
  })
  for (let i = 0; i < 10; i++) {
    for (const key of ['2', '4', 'OK']) await user.click(screen.getByRole('button', { name: key }))
    if (i < 9) await waitFor(() => expect(screen.getByTestId('equation')).toHaveTextContent('3 × 8 = ?'))
  }
  expect(await screen.findByText('Goed gedaan!')).toBeInTheDocument()
  await user.click(await screen.findByRole('button', { name: 'Open je schatkist!' }))
  await user.click(screen.getByRole('button', { name: 'Tik op de kist!' }))
  await user.click(await screen.findByRole('button', { name: 'Verder' }, { timeout: 3000 }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tafels')
}, 20_000)
