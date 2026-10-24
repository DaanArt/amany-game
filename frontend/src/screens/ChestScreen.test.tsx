import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { gameState } from '../test/fixtures'
import { ChestScreen, OPEN_DELAY_MS } from './ChestScreen'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const figures = gameState().figures

test('tapping the chest reveals a new figure once', () => {
  render(
    <ChestScreen
      chest={{ figure_id: 'amira', rarity: 'legendarisch', duplicate: false, coins_gained: 0 }}
      figures={figures}
      onDone={vi.fn()}
    />,
  )
  const chest = screen.getByRole('button', { name: 'Tik op de kist!' })
  fireEvent.click(chest)
  fireEvent.click(chest)
  act(() => vi.advanceTimersByTime(OPEN_DELAY_MS))
  expect(screen.getAllByText('Sterrenprinses Amira')).toHaveLength(1)
  expect(screen.getByText('Nieuw!')).toBeInTheDocument()
  expect(screen.getByText('Legendarisch')).toBeInTheDocument()
})

test('a duplicate shows the coins it gave', () => {
  render(
    <ChestScreen
      chest={{ figure_id: 'pip', rarity: 'gewoon', duplicate: true, coins_gained: 1 }}
      figures={figures}
      onDone={vi.fn()}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Tik op de kist!' }))
  act(() => vi.advanceTimersByTime(OPEN_DELAY_MS))
  expect(screen.getByText('Die had je al! +1 munten')).toBeInTheDocument()
})
