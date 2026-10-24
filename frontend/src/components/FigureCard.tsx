import type { FigureState, Rarity } from '../lib/api'

export const RARITY_LABEL: Record<Rarity, string> = {
  gewoon: 'Gewoon',
  zeldzaam: 'Zeldzaam',
  episch: 'Episch',
  legendarisch: 'Legendarisch',
}

type Props = { figure: FigureState; hidden?: boolean; big?: boolean }

export function FigureCard({ figure, hidden = false, big = false }: Props) {
  const color = `var(--rarity-${figure.rarity})`
  if (hidden) {
    return (
      <div className="figure-card hidden" aria-label="Nog niet gevonden">
        <div className="figure-art">?</div>
      </div>
    )
  }
  return (
    <div className={big ? 'figure-card big' : 'figure-card'} style={{ borderColor: color }}>
      <div className="figure-art" style={{ background: color }}>
        {figure.image ? <img src={figure.image} alt="" /> : figure.emoji}
      </div>
      <div className="figure-name">{figure.name}</div>
      <div className="figure-rarity" style={{ color }}>
        {RARITY_LABEL[figure.rarity]}
      </div>
      {figure.count > 1 && <div className="figure-count">×{figure.count}</div>}
    </div>
  )
}
