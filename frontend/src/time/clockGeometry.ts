import type { Time } from './dutchTime'

/** Minutes on a 12-hour dial, 0–719 (0 = 12:00). */
export type DialMinutes = number

const DIAL = 12 * 60

/** Hand angles in degrees, clockwise from 12. */
export function handAngles(t: Time): { hour: number; minute: number } {
  return { hour: (t.hour % 12) * 30 + t.minute * 0.5, minute: t.minute * 6 }
}

/** Angle of a point relative to the clock centre (screen coordinates, y down). */
export function pointToAngle(dx: number, dy: number): number {
  return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360
}

function snapMinute(angle: number, step: 1 | 5): number {
  return (Math.round(angle / 6 / step) * step) % 60
}

/** Puts the minute hand where she tapped, keeping the hour (a tap is not a drag past 12). */
export function placeMinuteHand(dial: DialMinutes, angle: number, step: 1 | 5): DialMinutes {
  return Math.floor(dial / 60) * 60 + snapMinute(angle, step)
}

/** Moves the minute hand; the hour hand follows like real clock gears. */
export function dragMinuteHand(dial: DialMinutes, angle: number, step: 1 | 5): DialMinutes {
  const oldMinute = dial % 60
  const newMinute = snapMinute(angle, step)
  let hour = Math.floor(dial / 60)
  if (oldMinute >= 45 && newMinute < 15) hour += 1
  if (oldMinute < 15 && newMinute >= 45) hour -= 1
  return (((hour * 60 + newMinute) % DIAL) + DIAL) % DIAL
}

/** Moves the hour hand by whole hours, keeping the minutes. */
export function dragHourHand(dial: DialMinutes, angle: number): DialMinutes {
  const minute = dial % 60
  const hour = ((Math.round((angle - minute * 0.5) / 30) % 12) + 12) % 12
  return hour * 60 + minute
}

export function dialMatches(dial: DialMinutes, t: Time): boolean {
  return dial === (t.hour % 12) * 60 + t.minute
}

export function dialToTime(dial: DialMinutes): Time {
  return { hour: Math.floor(dial / 60), minute: dial % 60 }
}
