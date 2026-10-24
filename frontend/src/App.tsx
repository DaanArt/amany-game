import { useCallback, useEffect, useState } from 'react'
import { getState, UnauthorizedError, type GameState, type LevelState } from './lib/api'
import { MuteButton } from './components/MuteButton'
import { SketchButton } from './components/SketchButton'
import { HubScreen } from './screens/HubScreen'
import { LevelMapScreen } from './screens/LevelMapScreen'
import { PinScreen } from './screens/PinScreen'
import { PlayScreen, type RunOutcome } from './screens/PlayScreen'
import { ResultScreen } from './screens/ResultScreen'

type Screen =
  | { name: 'loading' }
  | { name: 'offline' }
  | { name: 'pin' }
  | { name: 'hub' }
  | { name: 'levels' }
  | { name: 'play'; level: LevelState; attempt: number }
  | { name: 'result'; level: LevelState; outcome: RunOutcome }

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'loading' })
  const [game, setGame] = useState<GameState | null>(null)

  const handleError = useCallback((error: unknown) => {
    setScreen(error instanceof UnauthorizedError ? { name: 'pin' } : { name: 'offline' })
  }, [])

  const load = useCallback(() => {
    getState()
      .then((state) => {
        setGame(state)
        setScreen({ name: 'hub' })
      })
      .catch(handleError)
  }, [handleError])

  useEffect(load, [load])

  const play = (level: LevelState) => setScreen({ name: 'play', level, attempt: Date.now() })
  const toLevels = () => setScreen({ name: 'levels' })

  return (
    <>
      <MuteButton />
      {renderScreen()}
    </>
  )

  function renderScreen() {
    switch (screen.name) {
      case 'loading':
        return <main className="screen centered">⏳</main>
      case 'offline':
        return (
          <main className="screen centered">
            <h1>Oeps, de schatkist is even niet bereikbaar.</h1>
            <SketchButton big onClick={load}>
              Probeer opnieuw
            </SketchButton>
          </main>
        )
      case 'pin':
        return <PinScreen onLoggedIn={load} />
      case 'hub':
        return <HubScreen state={game!} onPlayTime={toLevels} onAlbum={() => {}} />
      case 'levels':
        return <LevelMapScreen state={game!} onPlay={play} onBack={() => setScreen({ name: 'hub' })} />
      case 'play': {
        const { level } = screen
        return (
          <PlayScreen
            key={screen.attempt}
            levelId={level.id}
            budgetSeconds={level.time_budget_seconds}
            onFinish={(outcome) => setScreen({ name: 'result', level, outcome })}
            onQuit={toLevels}
          />
        )
      }
      case 'result':
        return (
          <ResultScreen
            levelId={screen.level.id}
            outcome={screen.outcome}
            onSaved={setGame}
            onOpenChest={toLevels}
            onRetry={() => play(screen.level)}
            onBack={toLevels}
            onError={handleError}
          />
        )
    }
  }
}
