import { formatDigital, type Time } from '../time/dutchTime'

export function DigitalClock({ time, small = false }: { time: Time; small?: boolean }) {
  return <div className={small ? 'digital-clock small' : 'digital-clock'}>{formatDigital(time)}</div>
}
