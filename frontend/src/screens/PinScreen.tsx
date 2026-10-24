import { useState } from 'react'
import { ApiError, login, UnauthorizedError } from '../lib/api'
import { SketchButton } from '../components/SketchButton'

const MAX_DIGITS = 8
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK']

export function PinScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [digits, setDigits] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!digits || busy) return
    setBusy(true)
    try {
      await login(digits)
      onLoggedIn()
    } catch (error) {
      setDigits('')
      if (error instanceof UnauthorizedError) setMessage('Oeps, dat is niet goed. Probeer het nog eens!')
      else if (error instanceof ApiError && error.status === 429) setMessage('Even wachten en dan opnieuw proberen.')
      else setMessage('Oeps, er ging iets mis. Probeer het nog eens!')
    } finally {
      setBusy(false)
    }
  }

  const press = (key: string) => {
    setMessage(null)
    if (key === 'OK') void submit()
    else if (key === '⌫') setDigits((d) => d.slice(0, -1))
    else setDigits((d) => (d.length < MAX_DIGITS ? d + key : d))
  }

  return (
    <main className="screen pin-screen">
      <h1>Wat is de geheime code?</h1>
      <div className="pin-dots" aria-label={`${digits.length} cijfers`}>
        {Array.from({ length: Math.max(4, digits.length) }, (_, i) => (
          <span key={i} className={i < digits.length ? 'dot filled' : 'dot'} />
        ))}
      </div>
      {message && <p className="pin-message">{message}</p>}
      <div className="numpad">
        {KEYS.map((key) => (
          <SketchButton
            key={key}
            onClick={() => press(key)}
            color={key === 'OK' ? 'var(--mint)' : undefined}
            disabled={busy}
          >
            {key}
          </SketchButton>
        ))}
      </div>
    </main>
  )
}
