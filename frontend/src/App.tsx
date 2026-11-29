import { useCallback, useEffect, useState } from 'react'
import type { Game } from './game/catalog'
import { getState, UnauthorizedError, type ChestResult, type GameState, type LevelState } from './lib/api'
import { MuteButton } from './components/MuteButton'
import { SketchButton } from './components/SketchButton'
import { AlbumScreen } from './screens/AlbumScreen'
import { ChestScreen } from './screens/ChestScreen'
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
  | { name: 'levels'; game: Game }
  | { name: 'play'; level: LevelState; attempt: number }
  | { name: 'result'; level: LevelState; outcome: RunOutcome }
  | { name: 'chest'; chest: ChestResult; returnTo: Game | 'album' }
  | { name: 'album' }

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
  // Every way out of a level leads back to the map of the game she was playing.
  const toLevels = (game: Game) => setScreen({ name: 'levels', game })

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
        return (
          <HubScreen
            state={game!}
            onPlayTime={() => toLevels('time')}
            onPlayTafels={() => toLevels('tafels')}
            onAlbum={() => setScreen({ name: 'album' })}
          />
        )
      case 'levels':
        return <LevelMapScreen game={screen.game} state={game!} onPlay={play} onBack={() => setScreen({ name: 'hub' })} />
      case 'play': {
        const { level } = screen
        return (
          <PlayScreen
            key={screen.attempt}
            levelId={level.id}
            budgetSeconds={level.time_budget_seconds}
            onFinish={(outcome) => setScreen({ name: 'result', level, outcome })}
            onQuit={() => toLevels(level.game)}
          />
        )
      }
      case 'result':
        return (
          <ResultScreen
            levelId={screen.level.id}
            outcome={screen.outcome}
            onSaved={setGame}
            onOpenChest={(chest) => setScreen({ name: 'chest', chest, returnTo: screen.level.game })}
            onRetry={() => play(screen.level)}
            onBack={() => toLevels(screen.level.game)}
            onError={handleError}
          />
        )
      case 'chest':
        return <ChestScreen chest={screen.chest} figures={game!.figures} onDone={() => (screen.returnTo === 'album' ? setScreen({ name: 'album' }) : toLevels(screen.returnTo))} />
      case 'album':
        return (
          <AlbumScreen
            state={game!}
            onChest={(chest, state) => {
              setGame(state)
              setScreen({ name: 'chest', chest, returnTo: 'album' })
            }}
            onBack={() => setScreen({ name: 'hub' })}
            onError={handleError}
          />
        )
    }
  }
}
