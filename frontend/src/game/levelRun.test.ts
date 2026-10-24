import { expect, test } from 'vitest'
import { initRun, runReducer, type RunAction, type RunState } from './levelRun'

const play = (s: RunState, ...actions: RunAction[]) => actions.reduce(runReducer, s)
const right: RunAction = { type: 'answer', correct: true }
const wrong: RunAction = { type: 'answer', correct: false }
const next: RunAction = { type: 'feedbackDone' }

test('ten correct answers pass with time left', () => {
  let s = initRun(120)
  for (let i = 0; i < 10; i++) s = play(s, { type: 'tick', seconds: 3 }, right, next)
  expect(s.status).toBe('passed')
  expect(s.secondsLeft).toBe(90)
  expect(s.mistakes).toBe(0)
})

test('wrong answer costs 5 seconds and stays on question', () => {
  const s = play(initRun(120), wrong)
  expect(s).toMatchObject({ secondsLeft: 115, questionIndex: 0, mistakes: 1, penaltyCount: 1, status: 'playing' })
})

test('fifth mistake fails', () => {
  const four = play(initRun(120), wrong, wrong, wrong, wrong)
  expect(four.status).toBe('playing')
  const five = runReducer(four, wrong)
  expect(five).toMatchObject({ status: 'failed', failReason: 'mistakes', mistakes: 5 })
})

test('penalty can run out the clock', () => {
  expect(play(initRun(4), wrong)).toMatchObject({ status: 'failed', failReason: 'time', secondsLeft: 0 })
})

test('tick to zero fails on time', () => {
  expect(play(initRun(10), { type: 'tick', seconds: 10.5 })).toMatchObject({
    status: 'failed',
    failReason: 'time',
    secondsLeft: 0,
  })
})

test('answers are ignored during feedback', () => {
  const s = play(initRun(120), right, right, wrong)
  expect(s).toMatchObject({ status: 'feedback', questionIndex: 0, mistakes: 0, secondsLeft: 120 })
  expect(runReducer(s, next)).toMatchObject({ status: 'playing', questionIndex: 1 })
})

test('pause stops ticks and answers', () => {
  const paused = play(initRun(120), { type: 'pause' }, { type: 'tick', seconds: 30 }, wrong)
  expect(paused).toMatchObject({ secondsLeft: 120, mistakes: 0, paused: true })
  const resumed = play(paused, { type: 'resume' }, { type: 'tick', seconds: 1 })
  expect(resumed).toMatchObject({ secondsLeft: 119, paused: false })
})

test('feedback time is not counted', () => {
  const s = play(initRun(120), right, { type: 'tick', seconds: 5 })
  expect(s.secondsLeft).toBe(120)
})

test('finished runs ignore further actions', () => {
  const failed = play(initRun(4), wrong)
  expect(play(failed, { type: 'tick', seconds: 1 }, right, next)).toEqual(failed)
})
