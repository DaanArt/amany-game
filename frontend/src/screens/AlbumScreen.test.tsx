import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { buyGoldenChest, type ChestResult } from '../lib/api'
import { gameState } from '../test/fixtures'
import { AlbumScreen } from './AlbumScreen'

vi.mock('../lib/api', async (importOriginal) => ({ ...(await importOriginal()), buyGoldenChest: vi.fn() }))

afterEach(() => vi.resetAllMocks())

function withFound(coins: number) {
  const state = gameState({ coins })
  state.figures[0].count = 2
  return state
}

test('shows found figures, hides the rest, and counts them', () => {
  render(<AlbumScreen state={withFound(0)} onChest={vi.fn()} onBack={vi.fn()} onError={vi.fn()} />)
  expect(screen.getByText('1 / 2 gevonden')).toBeInTheDocument()
  expect(screen.getByText('Pip de Egel')).toBeInTheDocument()
  expect(screen.getByText('×2')).toBeInTheDocument()
  expect(screen.queryByText('Sterrenprinses Amira')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Gouden kist/ })).toBeDisabled()
})

test('buying a golden chest opens it', async () => {
  const chest: ChestResult = { figure_id: 'amira', rarity: 'legendarisch', duplicate: false, coins_gained: 0 }
  vi.mocked(buyGoldenChest).mockResolvedValue({ chest, state: withFound(5) })
  const onChest = vi.fn()
  render(<AlbumScreen state={withFound(15)} onChest={onChest} onBack={vi.fn()} onError={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: /Gouden kist/ }))
  expect(onChest).toHaveBeenCalledWith(chest, withFound(5))
})
