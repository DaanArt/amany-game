import { pick, shuffle, type Rng } from '../lib/rng'
import { dayPart, formatDigital, sameOnDial, spokenTime, type Time } from './dutchTime'
import { SITUATIONS } from './situations'

export const TIME_LEVEL_IDS = [
  'time.analog.1',
  'time.analog.2',
  'time.analog.3',
  'time.analog.4',
  'time.analog.5',
  'time.digital.1',
  'time.digital.2',
  'time.digital.3',
  'time.digital.4',
  'time.digital.5',
  'time.mix.1',
  'time.mix.2',
  'time.mix.3',
] as const

export type TimeLevelId = (typeof TIME_LEVEL_IDS)[number]

export type ClockView = { analog?: Time; digital?: Time }
/** An answer option: shown as a label, an analog clock, or a digital clock. */
export type Option = { time: Time; label?: string; analog?: boolean; digital?: boolean }
export type ChooseQuestion = {
  kind: 'choose'
  prompt: string
  show: ClockView
  target: Time
  options: Option[]
  correctIndex: number
}
export type SetQuestion = { kind: 'set'; prompt: string; show: ClockView; target: Time; step: 1 | 5 }
export type Question = ChooseQuestion | SetQuestion

export const QUESTIONS_PER_LEVEL = 10
const OPTIONS_PER_QUESTION = 4

type Format =
  | 'analogToSpoken'
  | 'spokenToAnalog'
  | 'digitalToSpoken'
  | 'spokenToDigital'
  | 'analogToDigital'
  | 'digitalToAnalog'
  | 'setClock'
  | 'situation'

type LevelSpec = { hours: number[]; minutes: number[]; formats: Format[]; withDayPart: boolean }

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const ALL_HOURS = range(0, 23)
const ANALOG_HOURS = range(1, 12)
const FIVES = [5, 10, 20, 25, 35, 40, 50, 55]
const ANY_MINUTE = range(0, 59).filter((m) => m % 5 !== 0)
const FIVE_STEPS = range(0, 11).map((i) => i * 5)
const ANALOG: Format[] = ['analogToSpoken', 'spokenToAnalog']
const DIGITAL: Format[] = ['digitalToSpoken', 'spokenToDigital']

const SPECS: Record<TimeLevelId, LevelSpec> = {
  'time.analog.1': { hours: ANALOG_HOURS, minutes: [0], formats: ANALOG, withDayPart: false },
  'time.analog.2': { hours: ANALOG_HOURS, minutes: [30], formats: ANALOG, withDayPart: false },
  'time.analog.3': { hours: ANALOG_HOURS, minutes: [15, 45], formats: ANALOG, withDayPart: false },
  'time.analog.4': { hours: ANALOG_HOURS, minutes: FIVES, formats: ANALOG, withDayPart: false },
  'time.analog.5': { hours: ANALOG_HOURS, minutes: ANY_MINUTE, formats: ANALOG, withDayPart: false },
  'time.digital.1': { hours: ANALOG_HOURS, minutes: [0], formats: DIGITAL, withDayPart: false },
  'time.digital.2': { hours: [...range(13, 23), 0], minutes: [0], formats: DIGITAL, withDayPart: true },
  'time.digital.3': { hours: ALL_HOURS, minutes: [15, 30, 45], formats: DIGITAL, withDayPart: true },
  'time.digital.4': { hours: ALL_HOURS, minutes: FIVES, formats: DIGITAL, withDayPart: true },
  'time.digital.5': { hours: ALL_HOURS, minutes: ANY_MINUTE, formats: DIGITAL, withDayPart: true },
  'time.mix.1': {
    hours: ALL_HOURS,
    minutes: [0, 15, 30, 45],
    formats: ['analogToDigital', 'digitalToAnalog'],
    withDayPart: false,
  },
  'time.mix.2': { hours: ALL_HOURS, minutes: FIVE_STEPS, formats: ['setClock'], withDayPart: false },
  'time.mix.3': { hours: ALL_HOURS, minutes: FIVE_STEPS, formats: ['situation'], withDayPart: true },
}

const sameExact = (a: Time, b: Time) => a.hour === b.hour && a.minute === b.minute
const at = (hour: number, minute: number): Time => ({ hour: ((hour % 24) + 24) % 24, minute })

/** Wrong-but-plausible readings of a time, most typical mistakes first. */
export function mistakeVariants(t: Time): Time[] {
  const variants = [at(t.hour - 1, t.minute), at(t.hour + 1, t.minute)]
  if (t.minute % 5 === 0) {
    // Hour and minute hand read the other way round.
    const dialHour = t.minute / 5 || 12
    variants.push(at(dialHour + (t.hour >= 12 ? 12 : 0), (t.hour % 12) * 5))
  }
  variants.push(at(t.hour + 12, t.minute), at(t.hour - 10, t.minute), at(t.hour + 10, t.minute))
  if (t.minute !== 0 && t.minute !== 30) variants.push(at(t.hour, 60 - t.minute))
  const unique: Time[] = []
  for (const v of variants) {
    if (!sameExact(v, t) && !unique.some((u) => sameExact(u, v))) unique.push(v)
  }
  return unique
}

/** Whether options must differ as exact 24h times, or already on the dial. */
function needsExactDistinction(format: Format, withDayPart: boolean): boolean {
  switch (format) {
    case 'analogToDigital':
    case 'situation':
      return true
    case 'digitalToSpoken':
    case 'spokenToDigital':
      return withDayPart
    default:
      return false
  }
}

function buildOptions(target: Time, pool: () => Time, exact: boolean, rng: Rng): Time[] {
  const clashes = (a: Time, b: Time) => (exact ? sameExact(a, b) : sameOnDial(a, b))
  const chosen = [target]
  const tryAdd = (t: Time) => {
    if (chosen.length < OPTIONS_PER_QUESTION && !chosen.some((c) => clashes(c, t))) chosen.push(t)
  }
  for (const v of shuffle(rng, mistakeVariants(target)).slice(0, 3)) tryAdd(v)
  while (chosen.length < OPTIONS_PER_QUESTION) tryAdd(pool())
  return shuffle(rng, chosen)
}

function makeQuestion(id: TimeLevelId, rng: Rng): Question {
  const spec = SPECS[id]
  const format = pick(rng, spec.formats)
  const situation = format === 'situation' ? pick(rng, SITUATIONS) : undefined
  const hours = situation ? range(situation.fromHour, situation.toHour) : spec.hours
  const target = at(pick(rng, hours), pick(rng, spec.minutes))
  const fromPool = () => at(pick(rng, spec.hours), pick(rng, spec.minutes))
  const spoken = spokenTime(target, { withDayPart: spec.withDayPart })

  if (format === 'setClock') {
    return { kind: 'set', prompt: `Zet de klok op ${formatDigital(target)}`, show: { digital: target }, target, step: 5 }
  }

  const times = buildOptions(target, fromPool, needsExactDistinction(format, spec.withDayPart), rng)
  const asLabel = (time: Time): Option => ({ time, label: spokenTime(time, { withDayPart: spec.withDayPart }) })
  const asAnalog = (time: Time): Option => ({ time, analog: true })
  const asDigital = (time: Time): Option => ({ time, digital: true })

  const variants: Record<Exclude<Format, 'setClock'>, () => Omit<ChooseQuestion, 'kind' | 'target' | 'correctIndex'>> = {
    analogToSpoken: () => ({ prompt: 'Hoe laat is het?', show: { analog: target }, options: times.map(asLabel) }),
    spokenToAnalog: () => ({ prompt: `Welke klok staat op ${spoken}?`, show: {}, options: times.map(asAnalog) }),
    digitalToSpoken: () => ({ prompt: 'Hoe laat is het?', show: { digital: target }, options: times.map(asLabel) }),
    spokenToDigital: () => ({
      prompt: `Hoe schrijf je ${spoken} op een digitale klok?`,
      show: {},
      options: times.map(asDigital),
    }),
    analogToDigital: () => ({
      prompt: `Het is ${dayPart(target.hour)}. Welke digitale tijd hoort bij deze klok?`,
      show: { analog: target },
      options: times.map(asDigital),
    }),
    digitalToAnalog: () => ({
      prompt: `Welke klok hoort bij ${formatDigital(target)}?`,
      show: { digital: target },
      options: times.map(asAnalog),
    }),
    situation: () => ({
      prompt: `${situation!.text.replace('{t}', spoken)} Welke tijd is dat?`,
      show: {},
      options: times.map(asDigital),
    }),
  }
  const correctIndex = times.findIndex((t) => sameExact(t, target))
  return { kind: 'choose', target, correctIndex, ...variants[format]() }
}

/** Ten questions for a level, each about a different time. */
export function generateLevel(id: TimeLevelId, rng: Rng): Question[] {
  const questions: Question[] = []
  const seen = new Set<string>()
  while (questions.length < QUESTIONS_PER_LEVEL) {
    const q = makeQuestion(id, rng)
    const key = formatDigital(q.target)
    if (seen.has(key)) continue
    seen.add(key)
    questions.push(q)
  }
  return questions
}
