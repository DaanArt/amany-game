import { useEffect, useRef, useState } from 'react'
import { AnalogClock } from '../components/AnalogClock'
import { AnswerPad } from '../components/AnswerPad'
import { DigitalClock } from '../components/DigitalClock'
import { SettableClock } from '../components/SettableClock'
import { SketchButton } from '../components/SketchButton'
import { MAX_MISTAKES, QUESTIONS_PER_LEVEL } from '../game/levelRun'
import { useLevelRun } from '../game/useLevelRun'
import { playSound } from '../lib/sound'
import { canSubmit, erase, pressDigit, type PadKey } from '../tafels/answerInput'
import { generateTafelsLevel, type TafelQuestion } from '../tafels/questions'
import { newId } from '../lib/id'
import { dialMatches } from '../time/clockGeometry'
import type { LevelId, TafelsLevelId } from '../game/catalog'
import { generateLevel, type ChooseQuestion, type Option, type Question, type SetQuestion, type TimeLevelId } from '../time/questions'

export type RunOutcome = { passed: true; runId: string; secondsLeft: number } | { passed: false; reason: 'time' | 'mistakes' }

type Props = {
  levelId: LevelId
  budgetSeconds: number
  questions?: (Question | TafelQuestion)[]
  onFinish: (outcome: RunOutcome) => void
  onQuit: () => void
}

export function PlayScreen({ levelId, budgetSeconds, questions: given, onFinish, onQuit }: Props) {
  const [questions] = useState(() => given ?? generate(levelId))
  const [runId] = useState(() => newId())
  const { state, answer } = useLevelRun(budgetSeconds)
  const finished = useRef(false)
  const question = questions[state.questionIndex]

  useEffect(() => {
    if (finished.current || (state.status !== 'passed' && state.status !== 'failed')) return
    finished.current = true
    if (state.status === 'passed') {
      playSound('pass')
      onFinish({ passed: true, runId, secondsLeft: state.secondsLeft })
    } else {
      playSound('fail')
      onFinish({ passed: false, reason: state.failReason ?? 'time' })
    }
  }, [state.status, state.secondsLeft, state.failReason, runId, onFinish])

  const respond = (correct: boolean) => {
    if (state.status !== 'playing' || state.paused) return
    playSound(correct ? 'correct' : 'wrong')
    answer(correct)
  }

  const timeFraction = Math.max(0, state.secondsLeft / budgetSeconds)

  return (
    <main className="screen play-screen">
      <header className="play-header">
        <SketchButton className="quit-button" onClick={onQuit} aria-label="Stoppen">
          ✕
        </SketchButton>
        <div className="progress-dots" aria-label={`Vraag ${state.questionIndex + 1} van ${QUESTIONS_PER_LEVEL}`}>
          {Array.from({ length: QUESTIONS_PER_LEVEL }, (_, i) => (
            <span key={i} className={i < state.questionIndex ? 'dot done' : i === state.questionIndex ? 'dot now' : 'dot'} />
          ))}
        </div>
        <div className="hearts" aria-label={`Nog ${MAX_MISTAKES - state.mistakes} foutjes over`}>
          {Array.from({ length: MAX_MISTAKES }, (_, i) => (
            <span key={i}>{i < MAX_MISTAKES - state.mistakes ? '❤️' : '🤍'}</span>
          ))}
        </div>
      </header>

      <div className="time-bar" aria-label="Tijd">
        <span className="hourglass">⏳</span>
        <div className="time-track">
          <div
            className={timeFraction < 0.25 ? 'time-fill low' : 'time-fill'}
            style={{ width: `${timeFraction * 100}%` }}
          />
        </div>
        {state.penaltyCount > 0 && (
          <span key={state.penaltyCount} className="penalty-pop">
            −5
          </span>
        )}
      </div>

      <h2 className="prompt">{question.prompt}</h2>

      {question.kind === 'tafel' ? (
        <TafelBody
          key={state.questionIndex}
          question={question}
          feedback={state.status === 'feedback'}
          paused={state.paused}
          onAnswer={respond}
        />
      ) : question.kind === 'choose' ? (
        <ChooseBody key={state.questionIndex} question={question} feedback={state.status === 'feedback'} onAnswer={respond} />
      ) : (
        <SetBody key={state.questionIndex} question={question} feedback={state.status === 'feedback'} onAnswer={respond} />
      )}
    </main>
  )
}

function generate(levelId: LevelId): (Question | TafelQuestion)[] {
  return levelId.startsWith('tafels.')
    ? generateTafelsLevel(levelId as TafelsLevelId, Math.random)
    : generateLevel(levelId as TimeLevelId, Math.random)
}

type BodyProps<Q> = { question: Q; feedback: boolean; onAnswer: (correct: boolean) => void }

function ChooseBody({ question, feedback, onAnswer }: BodyProps<ChooseQuestion>) {
  const [wrong, setWrong] = useState<number[]>([])
  const [shaking, setShaking] = useState<number | null>(null)

  return (
    <div className="play-body">
      <Shown question={question} />
      <div className="options">
        {question.options.map((option, i) => {
          const isRight = i === question.correctIndex
          const classes = ['option', wrong.includes(i) && 'wrong', feedback && isRight && 'right', shaking === i && 'shake']
          return (
            <SketchButton
              key={i}
              className={classes.filter(Boolean).join(' ')}
              disabled={wrong.includes(i)}
              aria-label={optionName(option)}
              onClick={() => {
                if (feedback) return
                if (!isRight) {
                  setWrong((w) => [...w, i])
                  setShaking(i)
                }
                onAnswer(isRight)
              }}
            >
              <OptionFace option={option} />
            </SketchButton>
          )
        })}
      </div>
      {feedback && <div className="praise">Goed zo! ⭐</div>}
    </div>
  )
}

function SetBody({ question, feedback, onAnswer }: BodyProps<SetQuestion>) {
  const [dial, setDial] = useState(0)
  const [shake, setShake] = useState(0)
  // The same wrong dial is only charged once; she has to move a hand first.
  const [lastWrongDial, setLastWrongDial] = useState<number | null>(null)
  return (
    <div className="play-body">
      <Shown question={question} />
      <div className="set-area">
        <div className={shake ? 'shake' : undefined} key={shake}>
          <SettableClock step={question.step} value={dial} onChange={setDial} />
        </div>
        <SketchButton
          big
          color="var(--mint)"
          disabled={feedback || dial === lastWrongDial}
          onClick={() => {
            const correct = dialMatches(dial, question.target)
            if (!correct) {
              setShake((s) => s + 1)
              setLastWrongDial(dial)
            }
            onAnswer(correct)
          }}
        >
          Controleer
        </SketchButton>
      </div>
      {feedback && <div className="praise">Goed zo! ⭐</div>}
    </div>
  )
}

function TafelBody({ question, feedback, paused, onAnswer }: BodyProps<TafelQuestion> & { paused: boolean }) {
  const [value, setValue] = useState('')
  const [shake, setShake] = useState(0)
  const disabled = feedback || paused

  const press = (key: PadKey) => {
    if (disabled) return
    if (key === 'erase') setValue(erase)
    else if (key !== 'ok') setValue((v) => pressDigit(v, key))
    else if (canSubmit(value)) {
      const correct = Number(value) === question.answer
      if (!correct) {
        setValue('')
        setShake((n) => n + 1)
      }
      onAnswer(correct)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key: PadKey | null = /^[0-9]$/.test(e.key) ? (e.key as PadKey) : e.key === 'Backspace' ? 'erase' : e.key === 'Enter' ? 'ok' : null
      if (!key) return
      // Stops Enter from also clicking the pad button that has focus.
      e.preventDefault()
      press(key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const box = (
    <span key={shake} className={['answer-box', shake ? 'shake' : '', value ? '' : 'empty'].join(' ')}>
      {value || '?'}
    </span>
  )
  return (
    <div className="play-body">
      <p className="equation" data-testid="equation">
        {question.type === 'plain' ? (
          <>
            {question.a} × {question.table} = {box}
          </>
        ) : (
          <>
            {box} × {question.table} = {question.a * question.table}
          </>
        )}
      </p>
      <AnswerPad onKey={press} disabled={disabled} canSubmit={canSubmit(value)} />
      {feedback && <div className="praise">Goed zo! ⭐</div>}
    </div>
  )
}

function Shown({ question }: { question: Question }) {
  const { analog, digital } = question.show
  if (!analog && !digital) return null
  return (
    <div className="shown">
      {analog && <AnalogClock time={analog} size={260} aria-label="Klok" />}
      {digital && <DigitalClock time={digital} />}
    </div>
  )
}

function OptionFace({ option }: { option: Option }) {
  if (option.analog) return <AnalogClock time={option.time} size={130} aria-hidden />
  if (option.digital) return <DigitalClock time={option.time} small />
  return <span>{option.label}</span>
}

function optionName(option: Option): string {
  if (option.label) return option.label
  const hh = String(option.time.hour).padStart(2, '0')
  const mm = String(option.time.minute).padStart(2, '0')
  return option.analog ? `klok ${option.time.hour % 12 || 12}:${mm}` : `${hh}:${mm}`
}
