import { SketchButton } from '../components/SketchButton'
import type { Game, Track } from '../game/catalog'
import type { GameState, LevelState } from '../lib/api'

type Column = { track: Track; title: string; color: string }

const MAPS: Record<Game, { title: string; columns: Column[] }> = {
  time: {
    title: 'Klokkijken',
    columns: [
      { track: 'analog', title: 'Wijzerklok', color: 'var(--sky)' },
      { track: 'digital', title: 'Digitale klok', color: 'var(--mint)' },
      { track: 'mix', title: 'Klokken-mix', color: 'var(--lilac)' },
    ],
  },
  tafels: {
    title: 'Tafels',
    columns: [
      { track: 'plain', title: 'Tafels', color: 'var(--sky)' },
      { track: 'missing', title: 'Welk getal mist?', color: 'var(--mint)' },
      { track: 'mix', title: 'Tafel-mix', color: 'var(--lilac)' },
    ],
  },
}

type Props = { game: Game; state: GameState; onPlay: (level: LevelState) => void; onBack: () => void }

export function LevelMapScreen({ game, state, onPlay, onBack }: Props) {
  const map = MAPS[game]
  return (
    <main className={`screen level-map ${game}`}>
      <header className="top-bar">
        <SketchButton onClick={onBack}>← Terug</SketchButton>
        <h1>{map.title}</h1>
        <span className="coins">🪙 {state.coins}</span>
      </header>
      <div className="tracks">
        {map.columns.map(({ track, title, color }) => (
          <section key={track} className="track">
            <h2>{title}</h2>
            {state.levels
              .filter((level) => level.game === game && level.track === track)
              .map((level) => (
                <SketchButton
                  key={level.id}
                  className="level-button"
                  color={level.unlocked ? color : undefined}
                  disabled={!level.unlocked}
                  onClick={() => onPlay(level)}
                >
                  {/* Tafels titles already name the table, so no number in front. */}
                  {game === 'time' && <span className="level-index">{level.index}</span>}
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
