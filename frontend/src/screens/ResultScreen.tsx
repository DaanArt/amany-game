import { motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SketchButton } from '../components/SketchButton'
import { completeLevel, UnauthorizedError, type ChestResult, type CompleteResult, type GameState } from '../lib/api'
import type { LevelId } from '../time/questions'
import type { RunOutcome } from './PlayScreen'

type Props = {
  levelId: LevelId
  outcome: RunOutcome
  onSaved: (state: GameState) => void
  onOpenChest: (chest: ChestResult) => void
  onRetry: () => void
  onBack: () => void
  onError: (error: unknown) => void
}

export function ResultScreen({ levelId, outcome, onSaved, onOpenChest, onRetry, onBack, onError }: Props) {
  if (!outcome.passed) {
    return (
      <main className="screen centered result-screen">
        <div className="result-emoji">{outcome.reason === 'time' ? '⌛' : '🙈'}</div>
        <h1>{outcome.reason === 'time' ? 'De tijd is op!' : 'Oeps, te veel foutjes!'}</h1>
        <div className="button-row">
          <SketchButton big color="var(--mint)" onClick={onRetry}>
            Probeer opnieuw
          </SketchButton>
          <SketchButton big onClick={onBack}>
            Terug
          </SketchButton>
        </div>
      </main>
    )
  }
  return <PassedResult levelId={levelId} outcome={outcome} onSaved={onSaved} onOpenChest={onOpenChest} onError={onError} />
}

type PassedProps = Pick<Props, 'levelId' | 'onSaved' | 'onOpenChest' | 'onError'> & {
  outcome: Extract<RunOutcome, { passed: true }>
}

function PassedResult({ levelId, outcome, onSaved, onOpenChest, onError }: PassedProps) {
  const [result, setResult] = useState<CompleteResult | null>(null)
  const [failed, setFailed] = useState(false)
  const started = useRef(false)

  const save = useCallback(() => {
    setFailed(false)
    completeLevel(levelId, outcome.runId, outcome.secondsLeft)
      .then((r) => {
        setResult(r)
        onSaved(r.state)
      })
      .catch((error: unknown) => {
        if (error instanceof UnauthorizedError) onError(error)
        else setFailed(true)
      })
  }, [levelId, outcome.runId, outcome.secondsLeft, onSaved, onError])

  useEffect(() => {
    if (started.current) return
    started.current = true
    save()
  }, [save])

  if (failed) {
    return (
      <main className="screen centered result-screen">
        <h1>Oeps, er ging iets mis.</h1>
        <SketchButton big color="var(--mint)" onClick={save}>
          Probeer opnieuw
        </SketchButton>
      </main>
    )
  }

  return (
    <main className="screen centered result-screen">
      <h1>Goed gedaan!</h1>
      <div className="stars" aria-label={result ? `${result.stars} sterren` : undefined}>
        {[1, 2, 3].map((n) => (
          <motion.span
            key={n}
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: result ? 1 : 0, rotate: 0 }}
            transition={{ delay: 0.25 * n, type: 'spring', stiffness: 260, damping: 12 }}
          >
            {result && n <= result.stars ? '⭐' : '☆'}
          </motion.span>
        ))}
      </div>
      {result ? (
        <SketchButton big color="var(--sun)" onClick={() => onOpenChest(result.chest)}>
          Open je schatkist!
        </SketchButton>
      ) : (
        <p>Even opslaan…</p>
      )}
    </main>
  )
}
