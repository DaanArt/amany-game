import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { FEEDBACK_MS } from '../game/levelRun'
import type { ChooseQuestion } from '../time/questions'
import { PlayScreen } from './PlayScreen'

function question(n: number): ChooseQuestion {
  const time = (minute: number) => ({ hour: n, minute })
  return {
    kind: 'choose',
    prompt: `Vraag ${n}`,
    show: {},
    target: time(0),
    options: [
      { time: time(0), label: `goed ${n}` },
      { time: time(15), label: `fout a ${n}` },
      { time: time(30), label: `fout b ${n}` },
      { time: time(45), label: `fout c ${n}` },
    ],
    correctIndex: 0,
  }
}

const questions = Array.from({ length: 10 }, (_, i) => question(i + 1))

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('wrong option shows −5, gets disabled, and keeps the question', () => {
  render(<PlayScreen levelId="time.analog.1" budgetSeconds={120} questions={questions} onFinish={vi.fn()} onQuit={vi.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: 'fout a 1' }))
  expect(screen.getByText('−5')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'fout a 1' })).toBeDisabled()
  expect(screen.getByText('Vraag 1')).toBeInTheDocument()
})

test('onFinish is called with passed after all questions are answered correctly', () => {
  const onFinish = vi.fn()
  render(<PlayScreen levelId="time.analog.1" budgetSeconds={120} questions={questions} onFinish={onFinish} onQuit={vi.fn()} />)
  for (let n = 1; n <= 10; n++) {
    fireEvent.click(screen.getByRole('button', { name: `goed ${n}` }))
    act(() => vi.advanceTimersByTime(FEEDBACK_MS))
  }
  expect(onFinish).toHaveBeenCalledTimes(1)
  expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ passed: true, runId: expect.any(String) }))
  expect(onFinish.mock.calls[0][0].secondsLeft).toBeGreaterThan(100)
})

test('five wrong taps fail the level', () => {
  const onFinish = vi.fn()
  render(<PlayScreen levelId="time.analog.1" budgetSeconds={120} questions={questions} onFinish={onFinish} onQuit={vi.fn()} />)
  for (const name of ['fout a 1', 'fout b 1', 'fout c 1']) fireEvent.click(screen.getByRole('button', { name }))
  fireEvent.click(screen.getByRole('button', { name: 'goed 1' }))
  act(() => vi.advanceTimersByTime(FEEDBACK_MS))
  for (const name of ['fout a 2', 'fout b 2']) fireEvent.click(screen.getByRole('button', { name }))
  expect(onFinish).toHaveBeenCalledWith({ passed: false, reason: 'mistakes' })
})

test('the timer pauses while the page is hidden', () => {
  const onFinish = vi.fn()
  render(<PlayScreen levelId="time.analog.1" budgetSeconds={10} questions={questions} onFinish={onFinish} onQuit={vi.fn()} />)
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
  act(() => vi.advanceTimersByTime(30_000))
  expect(onFinish).not.toHaveBeenCalled()
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
  act(() => vi.advanceTimersByTime(11_000))
  expect(onFinish).toHaveBeenCalledWith({ passed: false, reason: 'time' })
})
