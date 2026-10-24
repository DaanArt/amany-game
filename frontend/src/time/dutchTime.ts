/** A time of day; hour is 0–23. */
export type Time = { hour: number; minute: number }

export type DayPart = "'s nachts" | "'s ochtends" | "'s middags" | "'s avonds"

const NUMBER_WORDS = [
  '',
  'één',
  'twee',
  'drie',
  'vier',
  'vijf',
  'zes',
  'zeven',
  'acht',
  'negen',
  'tien',
  'elf',
  'twaalf',
  'dertien',
  'veertien',
]

function hourWord(hour: number): string {
  return NUMBER_WORDS[hour % 12 || 12]
}

export function dayPart(hour: number): DayPart {
  if (hour < 6) return "'s nachts"
  if (hour < 12) return "'s ochtends"
  if (hour < 18) return "'s middags"
  return "'s avonds"
}

/** Dutch spoken time, e.g. 14:40 → "tien over half drie". */
export function spokenTime(t: Time, opts: { withDayPart?: boolean } = {}): string {
  const { hour, minute: m } = t
  const current = hourWord(hour)
  const next = hourWord(hour + 1)
  let phrase: string
  if (m === 0) phrase = `${current} uur`
  else if (m < 15) phrase = `${NUMBER_WORDS[m]} over ${current}`
  else if (m === 15) phrase = `kwart over ${current}`
  else if (m < 30) phrase = `${NUMBER_WORDS[30 - m]} voor half ${next}`
  else if (m === 30) phrase = `half ${next}`
  else if (m < 45) phrase = `${NUMBER_WORDS[m - 30]} over half ${next}`
  else if (m === 45) phrase = `kwart voor ${next}`
  else phrase = `${NUMBER_WORDS[60 - m]} voor ${next}`
  return opts.withDayPart ? `${phrase} ${dayPart(hour)}` : phrase
}

export function formatDigital(t: Time): string {
  return `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`
}

/** True when both times look identical on an analog clock. */
export function sameOnDial(a: Time, b: Time): boolean {
  return a.hour % 12 === b.hour % 12 && a.minute === b.minute
}
