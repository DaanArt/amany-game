import { QUESTIONS_PER_LEVEL } from '../time/questions'

export { QUESTIONS_PER_LEVEL }
export const PENALTY_SECONDS = 5
export const MAX_MISTAKES = 5
export const FEEDBACK_MS = 700

export type RunState = {
  questionIndex: number
  mistakes: number
  secondsLeft: number
  status: 'playing' | 'feedback' | 'passed' | 'failed'
  failReason?: 'time' | 'mistakes'
  paused: boolean
  /** Increments on every penalty, so the "−5" pop can re-animate. */
  penaltyCount: number
}

export type RunAction =
  | { type: 'answer'; correct: boolean }
  | { type: 'tick'; seconds: number }
  | { type: 'feedbackDone' }
  | { type: 'pause' }
  | { type: 'resume' }

export function initRun(budgetSeconds: number): RunState {
  return { questionIndex: 0, mistakes: 0, secondsLeft: budgetSeconds, status: 'playing', paused: false, penaltyCount: 0 }
}

function withTimeLeft(s: RunState, secondsLeft: number): RunState {
  return secondsLeft <= 0 ? { ...s, secondsLeft: 0, status: 'failed', failReason: 'time' } : { ...s, secondsLeft }
}

export function runReducer(s: RunState, a: RunAction): RunState {
  const active = s.status === 'playing' && !s.paused
  switch (a.type) {
    case 'answer': {
      if (!active) return s
      if (a.correct) return { ...s, status: 'feedback' }
      const mistakes = s.mistakes + 1
      const penalized = withTimeLeft({ ...s, mistakes, penaltyCount: s.penaltyCount + 1 }, s.secondsLeft - PENALTY_SECONDS)
      if (penalized.status === 'failed') return penalized
      return mistakes >= MAX_MISTAKES ? { ...penalized, status: 'failed', failReason: 'mistakes' } : penalized
    }
    case 'tick':
      return active ? withTimeLeft(s, s.secondsLeft - a.seconds) : s
    case 'feedbackDone': {
      if (s.status !== 'feedback') return s
      const questionIndex = s.questionIndex + 1
      return questionIndex >= QUESTIONS_PER_LEVEL ? { ...s, status: 'passed' } : { ...s, questionIndex, status: 'playing' }
    }
    case 'pause':
      return s.status === 'playing' || s.status === 'feedback' ? { ...s, paused: true } : s
    case 'resume':
      return { ...s, paused: false }
  }
}
