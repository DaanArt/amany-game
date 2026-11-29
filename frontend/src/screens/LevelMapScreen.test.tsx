import { render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { toGameState } from '../lib/api'
import { LevelMapScreen } from './LevelMapScreen'

const fresh = toGameState(0, [], [])
const levelButtons = () => screen.getAllByRole('button').filter((b) => b.textContent !== '← Terug')

test('the clock map shows only the 13 clock levels', () => {
  render(<LevelMapScreen game="time" state={fresh} onPlay={vi.fn()} onBack={vi.fn()} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Klokkijken')
  expect(levelButtons()).toHaveLength(13)
  expect(screen.queryByText(/Tafel van|Mix 1 t\/m/)).not.toBeInTheDocument()
})

test('the tafels map has three columns of 35 levels, with only tafel van 1 open', () => {
  render(<LevelMapScreen game="tafels" state={fresh} onPlay={vi.fn()} onBack={vi.fn()} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tafels')
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Tafels', 'Welk getal mist?', 'Tafel-mix'])
  expect(levelButtons()).toHaveLength(35)
  expect(levelButtons().filter((b) => !(b as HTMLButtonElement).disabled).map((b) => b.textContent)).toEqual(['Tafel van 1☆☆☆'])
})

test('tafels buttons show the title and stars, without an index number', () => {
  render(<LevelMapScreen game="tafels" state={fresh} onPlay={vi.fn()} onBack={vi.fn()} />)
  const button = screen.getByRole('button', { name: /Tafel van 8/ })
  expect(button).toHaveTextContent(/^Tafel van 8🔒$/)
  expect(within(button).queryByText('8')).not.toBeInTheDocument()
})
