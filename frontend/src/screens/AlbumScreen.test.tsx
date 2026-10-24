import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { gameState, jsonResponse } from '../test/fixtures'
import { AlbumScreen } from './AlbumScreen'

afterEach(() => vi.unstubAllGlobals())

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
  const chest = { figure_id: 'amira', rarity: 'legendarisch', duplicate: false, coins_gained: 0 }
  vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { chest, state: withFound(5) })))
  const onChest = vi.fn()
  render(<AlbumScreen state={withFound(15)} onChest={onChest} onBack={vi.fn()} onError={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: /Gouden kist/ }))
  expect(onChest).toHaveBeenCalledWith(chest, withFound(5))
})
