import { useState } from 'react'
import { isMuted, setMuted } from '../lib/sound'

export function MuteButton() {
  const [muted, setMutedState] = useState(isMuted)
  return (
    <button
      className="mute-button"
      aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
      onClick={() => {
        setMuted(!muted)
        setMutedState(!muted)
      }}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  )
}
