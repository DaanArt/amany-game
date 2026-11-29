import { useState } from 'react'
import { FigureCard, RARITY_LABEL } from '../components/FigureCard'
import { SketchButton } from '../components/SketchButton'
import { GOLDEN_CHEST_PRICE } from '../game/chests'
import { newId } from '../lib/id'
import { buyGoldenChest, UnauthorizedError, type ChestResult, type GameState, type Rarity } from '../lib/api'

const RARITY_ORDER: Rarity[] = ['gewoon', 'zeldzaam', 'episch', 'legendarisch']

type Props = {
  state: GameState
  onChest: (chest: ChestResult, state: GameState) => void
  onBack: () => void
  onError: (error: unknown) => void
}

export function AlbumScreen({ state, onChest, onBack, onError }: Props) {
  const [buying, setBuying] = useState(false)
  const [failed, setFailed] = useState(false)
  const found = state.figures.filter((f) => f.count > 0).length

  const buy = async () => {
    if (buying) return
    setBuying(true)
    setFailed(false)
    try {
      const result = await buyGoldenChest(newId())
      onChest(result.chest, result.state)
    } catch (error) {
      if (error instanceof UnauthorizedError) onError(error)
      else setFailed(true)
      setBuying(false)
    }
  }

  return (
    <main className="screen album-screen">
      <header className="top-bar">
        <SketchButton onClick={onBack}>← Terug</SketchButton>
        <h1>Mijn verzameling</h1>
        <span className="coins">🪙 {state.coins}</span>
      </header>
      <p className="album-count">
        {found} / {state.figures.length} gevonden
      </p>
      <SketchButton big color="var(--sun)" disabled={state.coins < GOLDEN_CHEST_PRICE || buying} onClick={buy}>
        🎁 Gouden kist ({GOLDEN_CHEST_PRICE} 🪙)
      </SketchButton>
      {failed && <p className="pin-message">Oeps, er ging iets mis. Probeer het nog eens!</p>}
      {RARITY_ORDER.map((rarity) => (
        <section key={rarity} className="album-section">
          <h2 style={{ color: `var(--rarity-${rarity})` }}>{RARITY_LABEL[rarity]}</h2>
          <div className="album-grid">
            {state.figures
              .filter((f) => f.rarity === rarity)
              .map((f) => (
                <FigureCard key={f.id} figure={f} hidden={f.count === 0} />
              ))}
          </div>
        </section>
      ))}
    </main>
  )
}
