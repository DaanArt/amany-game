import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { FigureCard } from '../components/FigureCard'
import { SketchButton } from '../components/SketchButton'
import type { ChestResult, FigureState } from '../lib/api'
import { playSound } from '../lib/sound'

export const OPEN_DELAY_MS = 1200

type Props = { chest: ChestResult; figures: FigureState[]; onDone: () => void }

export function ChestScreen({ chest, figures, onDone }: Props) {
  const [phase, setPhase] = useState<'closed' | 'wobbling' | 'open'>('closed')
  const figure = figures.find((f) => f.id === chest.figure_id)

  useEffect(() => {
    if (phase !== 'wobbling') return
    const id = setTimeout(() => {
      setPhase('open')
      playSound('reveal')
    }, OPEN_DELAY_MS)
    return () => clearTimeout(id)
  }, [phase])

  const glow = `var(--rarity-${chest.rarity})`
  const strongGlow = chest.rarity === 'episch' || chest.rarity === 'legendarisch'

  return (
    <main className="screen centered chest-screen">
      {phase !== 'open' ? (
        <motion.button
          className="chest"
          aria-label="Tik op de kist!"
          animate={phase === 'wobbling' ? { rotate: [0, -8, 8, -12, 12, -6, 0], scale: [1, 1.05, 1.1] } : { y: [0, -8, 0] }}
          transition={phase === 'wobbling' ? { duration: OPEN_DELAY_MS / 1000 } : { repeat: Infinity, duration: 1.6 }}
          onClick={() => {
            if (phase !== 'closed') return
            setPhase('wobbling')
            playSound('wobble')
          }}
        >
          <span className="chest-emoji">🎁</span>
          <span className="chest-hint">Tik op de kist!</span>
        </motion.button>
      ) : (
        <>
          <motion.div
            className="reveal"
            initial={{ scale: 0.2, rotate: -15, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14 }}
            style={{ boxShadow: `0 0 ${strongGlow ? 90 : 40}px ${strongGlow ? 30 : 10}px ${glow}` }}
          >
            {figure && <FigureCard figure={{ ...figure, count: 1 }} big />}
          </motion.div>
          <p className="reveal-note">
            {chest.duplicate
              ? `Die had je al! +${chest.coins_gained} ${chest.coins_gained === 1 ? 'munt' : 'munten'}`
              : 'Nieuw!'}
          </p>
          <SketchButton big color="var(--mint)" onClick={onDone}>
            Verder
          </SketchButton>
        </>
      )}
    </main>
  )
}
