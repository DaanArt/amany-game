import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { completeLevel, type ChestResult } from '../lib/api'
import { gameState } from '../test/fixtures'
import { ResultScreen } from './ResultScreen'

vi.mock('../lib/api', async (importOriginal) => ({ ...(await importOriginal()), completeLevel: vi.fn() }))

afterEach(() => vi.resetAllMocks())

const chest: ChestResult = { figure_id: 'pip', rarity: 'gewoon', duplicate: false, coins_gained: 0 }
const handlers = () => ({ onSaved: vi.fn(), onOpenChest: vi.fn(), onRetry: vi.fn(), onBack: vi.fn(), onError: vi.fn() })

test('a passed level is saved exactly once, then the chest can be opened', async () => {
  vi.mocked(completeLevel).mockResolvedValue({ stars: 2, chest, state: gameState() })
  const h = handlers()
  render(
    <StrictMode>
      <ResultScreen levelId="time.analog.1" outcome={{ passed: true, runId: 'run-1', secondsLeft: 40 }} {...h} />
    </StrictMode>,
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Open je schatkist!' }))
  expect(completeLevel).toHaveBeenCalledTimes(1)
  expect(h.onSaved).toHaveBeenCalledWith(gameState())
  expect(h.onOpenChest).toHaveBeenCalledWith(chest)
})

test('a network failure offers a retry that resends the same run id', async () => {
  vi.mocked(completeLevel)
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce({ stars: 3, chest, state: gameState() })
  render(<ResultScreen levelId="time.analog.1" outcome={{ passed: true, runId: 'run-9', secondsLeft: 90 }} {...handlers()} />)
  await userEvent.click(await screen.findByRole('button', { name: 'Probeer opnieuw' }))
  expect(await screen.findByRole('button', { name: 'Open je schatkist!' })).toBeInTheDocument()
  expect(vi.mocked(completeLevel).mock.calls).toEqual([
    ['time.analog.1', 'run-9', 90],
    ['time.analog.1', 'run-9', 90],
  ])
})

test('a failed level shows a friendly message and retry', async () => {
  const h = handlers()
  render(<ResultScreen levelId="time.analog.1" outcome={{ passed: false, reason: 'mistakes' }} {...h} />)
  expect(screen.getByText('Oeps, te veel foutjes!')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Probeer opnieuw' }))
  expect(h.onRetry).toHaveBeenCalled()
})
