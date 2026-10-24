import { useCallback, useEffect, useReducer } from 'react'
import { FEEDBACK_MS, initRun, runReducer, type RunState } from './levelRun'

const TICK_MS = 100

/** Runs the level clock: ticks while visible, pauses when the tablet sleeps or the tab is hidden. */
export function useLevelRun(budgetSeconds: number): { state: RunState; answer: (correct: boolean) => void } {
  const [state, dispatch] = useReducer(runReducer, budgetSeconds, initRun)
  const running = state.status === 'playing' || state.status === 'feedback'

  useEffect(() => {
    if (!running) return
    let last = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      dispatch({ type: 'tick', seconds: (now - last) / 1000 })
      last = now
    }, TICK_MS)
    return () => clearInterval(id)
  }, [running])

  useEffect(() => {
    const onVisibility = () => dispatch({ type: document.hidden ? 'pause' : 'resume' })
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (state.status !== 'feedback') return
    const id = setTimeout(() => dispatch({ type: 'feedbackDone' }), FEEDBACK_MS)
    return () => clearTimeout(id)
  }, [state.status, state.questionIndex])

  const answer = useCallback((correct: boolean) => dispatch({ type: 'answer', correct }), [])
  return { state, answer }
}
