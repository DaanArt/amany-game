import { SketchButton } from '../components/SketchButton'
import type { GameState, LevelState } from '../lib/api'

const TRACKS: { track: LevelState['track']; title: string; color: string }[] = [
  { track: 'analog', title: 'Wijzerklok', color: 'var(--sky)' },
  { track: 'digital', title: 'Digitale klok', color: 'var(--mint)' },
  { track: 'mix', title: 'Klokken-mix', color: 'var(--lilac)' },
]

type Props = { state: GameState; onPlay: (level: LevelState) => void; onBack: () => void }

export function LevelMapScreen({ state, onPlay, onBack }: Props) {
  return (
    <main className="screen level-map">
      <header className="top-bar">
        <SketchButton onClick={onBack}>← Terug</SketchButton>
        <h1>Klokkijken</h1>
        <span className="coins">🪙 {state.coins}</span>
      </header>
      <div className="tracks">
        {TRACKS.map(({ track, title, color }) => (
          <section key={track} className="track">
            <h2>{title}</h2>
            {state.levels
              .filter((level) => level.track === track)
              .map((level) => (
                <SketchButton
                  key={level.id}
                  className="level-button"
                  color={level.unlocked ? color : undefined}
                  disabled={!level.unlocked}
                  onClick={() => onPlay(level)}
                >
                  <span className="level-index">{level.index}</span>
                  <span className="level-title">{level.title}</span>
                  <span className="level-stars">
                    {level.unlocked ? [1, 2, 3].map((n) => (n <= (level.best_stars ?? 0) ? '⭐' : '☆')).join('') : '🔒'}
                  </span>
                </SketchButton>
              ))}
          </section>
        ))}
      </div>
    </main>
  )
}
