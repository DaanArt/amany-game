import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { FEEDBACK_MS } from '../game/levelRun'
import type { TafelQuestion } from '../tafels/questions'
import { PlayScreen } from './PlayScreen'

function plain(a: number, table: number): TafelQuestion {
  return { kind: 'tafel', type: 'plain', a, table, answer: a * table, prompt: 'Hoeveel is het?' }
}

function missing(a: number, table: number): TafelQuestion {
  return { kind: 'tafel', type: 'missing', a, table, answer: a, prompt: 'Welk getal mist?' }
}

const questions = Array.from({ length: 10 }, (_, i) => plain(i + 3 > 10 ? i - 7 : i + 3, 8))

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const equation = () => screen.getByTestId('equation').textContent
const tap = (...keys: string[]) => keys.forEach((name) => fireEvent.click(screen.getByRole('button', { name })))
const type = (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(window, { key }))

function renderPlay(qs: TafelQuestion[] = questions, onFinish = vi.fn()) {
  render(<PlayScreen levelId="tafels.plain.8" budgetSeconds={180} questions={qs} onFinish={onFinish} onQuit={vi.fn()} />)
  return onFinish
}

test('typing the right answer praises her and moves on', () => {
  renderPlay()
  expect(screen.getByText('Hoeveel is het?')).toBeInTheDocument()
  expect(equation()).toBe('3 × 8 = ?')
  tap('2', '4')
  expect(equation()).toBe('3 × 8 = 24')
  tap('OK')
  expect(screen.getByText('Goed zo! ⭐')).toBeInTheDocument()
  act(() => vi.advanceTimersByTime(FEEDBACK_MS))
  expect(equation()).toBe('4 × 8 = ?')
})

test('a wrong answer costs 5 seconds, clears the box and keeps the question', () => {
  renderPlay()
  tap('2', '5', 'OK')
  expect(screen.getByText('−5')).toBeInTheDocument()
  expect(equation()).toBe('3 × 8 = ?')
  expect(screen.getByLabelText('Nog 4 foutjes over')).toBeInTheDocument()
})

test('erase removes the last digit', () => {
  renderPlay()
  tap('2', '5', 'Wissen', '4')
  expect(equation()).toBe('3 × 8 = 24')
})

test('an empty box cannot be checked, not even with Enter', () => {
  renderPlay()
  expect(screen.getByRole('button', { name: 'OK' })).toBeDisabled()
  type('Enter')
  expect(screen.queryByText('−5')).not.toBeInTheDocument()
})

test('a hardware keyboard works too', () => {
  renderPlay()
  type('2', '5', 'Backspace', '4', 'Enter')
  expect(screen.getByText('Goed zo! ⭐')).toBeInTheDocument()
})

test('keys pressed during the praise do not count for the next question', () => {
  renderPlay()
  tap('2', '4', 'OK')
  type('9', 'Enter')
  expect(screen.getByRole('button', { name: '9' })).toBeDisabled()
  expect(equation()).toBe('3 × 8 = 24')
  act(() => vi.advanceTimersByTime(FEEDBACK_MS))
  expect(equation()).toBe('4 × 8 = ?')
  expect(screen.queryByText('−5')).not.toBeInTheDocument()
})

test('a missing-number question shows the product and asks for the factor', () => {
  renderPlay([missing(7, 8), ...questions.slice(1)])
  expect(screen.getByText('Welk getal mist?')).toBeInTheDocument()
  expect(equation()).toBe('? × 8 = 56')
  tap('7')
  expect(equation()).toBe('7 × 8 = 56')
  tap('OK')
  expect(screen.getByText('Goed zo! ⭐')).toBeInTheDocument()
})

test('ten right answers pass the level', () => {
  const onFinish = renderPlay()
  for (const q of questions) {
    tap(...String(q.answer).split(''), 'OK')
    act(() => vi.advanceTimersByTime(FEEDBACK_MS))
  }
  expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ passed: true }))
})
