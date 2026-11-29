/** The largest answer is 10 × 12 = 120. */
const MAX_DIGITS = 3

export type PadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'erase' | 'ok'

export function pressDigit(value: string, digit: string): string {
  if (value === '' && digit === '0') return value
  return value.length < MAX_DIGITS ? value + digit : value
}

export function erase(value: string): string {
  return value.slice(0, -1)
}

export function canSubmit(value: string): boolean {
  return value !== ''
}
