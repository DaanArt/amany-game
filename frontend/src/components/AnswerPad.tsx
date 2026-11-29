import type { PadKey } from '../tafels/answerInput'
import { SketchButton } from './SketchButton'

// Calculator order: 7 8 9 on top.
const KEYS: PadKey[] = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'erase', '0', 'ok']

type Props = { onKey: (key: PadKey) => void; disabled: boolean; canSubmit: boolean }

export function AnswerPad({ onKey, disabled, canSubmit }: Props) {
  return (
    <div className="numpad answer-pad">
      {KEYS.map((key) => (
        <SketchButton
          key={key}
          aria-label={key === 'erase' ? 'Wissen' : key === 'ok' ? 'OK' : key}
          color={key === 'ok' ? 'var(--mint)' : undefined}
          disabled={disabled || (key === 'ok' && !canSubmit)}
          onClick={() => onKey(key)}
        >
          {key === 'erase' ? '⌫' : key === 'ok' ? 'OK' : key}
        </SketchButton>
      ))}
    </div>
  )
}
