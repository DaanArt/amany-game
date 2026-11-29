import type { GameState } from '../lib/api'
import { SketchButton } from '../components/SketchButton'

type Props = { state: GameState; onPlayTime: () => void; onPlayTafels: () => void; onAlbum: () => void }

export function HubScreen({ state, onPlayTime, onPlayTafels, onAlbum }: Props) {
  const found = state.figures.filter((f) => f.count > 0).length
  return (
    <main className="screen hub-screen">
      <header className="top-bar">
        <h1>Amany's Schatkist</h1>
        <span className="coins">🪙 {state.coins}</span>
      </header>
      <div className="tile-grid">
        <SketchButton className="tile" color="var(--sky)" onClick={onPlayTime}>
          <span className="tile-icon">🕰️</span>
          Klokkijken
        </SketchButton>
        <SketchButton className="tile" color="var(--mint)" onClick={onPlayTafels}>
          <span className="tile-icon">✖️</span>
          Tafels
        </SketchButton>
        <SketchButton className="tile" disabled>
          <span className="tile-icon">➕</span>
          Rekenen
          <small>binnenkort</small>
        </SketchButton>
      </div>
      <SketchButton big color="var(--sun)" onClick={onAlbum}>
        🧸 Mijn verzameling ({found} / {state.figures.length})
      </SketchButton>
    </main>
  )
}
