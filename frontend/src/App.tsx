import { useCallback, useEffect, useState } from 'react'
import { getState, UnauthorizedError, type GameState } from './lib/api'
import { MuteButton } from './components/MuteButton'
import { SketchButton } from './components/SketchButton'
import { HubScreen } from './screens/HubScreen'
import { PinScreen } from './screens/PinScreen'

type Screen = { name: 'loading' } | { name: 'offline' } | { name: 'pin' } | { name: 'hub' }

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
        return <HubScreen state={game!} onPlayTime={() => {}} onAlbum={() => {}} />
    }
  }
}
