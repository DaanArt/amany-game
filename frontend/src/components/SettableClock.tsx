import { useRef, type PointerEvent } from 'react'
import { dialToTime, dragHourHand, dragMinuteHand, placeMinuteHand, pointToAngle, type DialMinutes } from '../time/clockGeometry'
import { AnalogClock } from './AnalogClock'

/** Touches closer to the centre than this (in viewBox units) move the hour hand. */
const HOUR_HAND_REACH = 58

type Props = { step: 1 | 5; value: DialMinutes; onChange: (dial: DialMinutes) => void; size?: number }

/**
 * An analog clock whose hands can be dragged. The whole face is the touch
 * target: near the centre grabs the hour hand, further out the minute hand.
 */
export function SettableClock({ step, value, onChange, size = 300 }: Props) {
  const dragging = useRef<'hour' | 'minute' | null>(null)
  const dial = useRef(value)
  dial.current = value

  const locate = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const scale = 200 / box.width
    const dx = (e.clientX - box.left) * scale - 100
    const dy = (e.clientY - box.top) * scale - 100
    return { angle: pointToAngle(dx, dy), radius: Math.hypot(dx, dy) }
  }

  const update = (next: DialMinutes) => {
    if (next === dial.current) return
    dial.current = next
    onChange(next)
  }

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging.current) return
    const { angle } = locate(e)
    update(dragging.current === 'hour' ? dragHourHand(dial.current, angle) : dragMinuteHand(dial.current, angle, step))
  }

  return (
    <AnalogClock
      time={dialToTime(value)}
      size={size}
      className="analog-clock settable"
      style={{ touchAction: 'none' }}
      aria-label="Zet de wijzers"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        const { angle, radius } = locate(e)
        dragging.current = radius < HOUR_HAND_REACH ? 'hour' : 'minute'
        update(dragging.current === 'hour' ? dragHourHand(dial.current, angle) : placeMinuteHand(dial.current, angle, step))
      }}
      onPointerMove={move}
      onPointerUp={() => (dragging.current = null)}
      onPointerCancel={() => (dragging.current = null)}
    />
  )
}
