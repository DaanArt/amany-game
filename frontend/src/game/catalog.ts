import type { TimeLevelId } from '../time/questions'

export type Rarity = 'gewoon' | 'zeldzaam' | 'episch' | 'legendarisch'
export const RARITIES: readonly Rarity[] = ['gewoon', 'zeldzaam', 'episch', 'legendarisch']

export type Game = 'time' | 'tafels'
export type Track = 'analog' | 'digital' | 'mix' | 'plain' | 'missing'
export type OddsTier = '1-2' | '3' | '4' | '5'

const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
type Table = (typeof TABLES)[number]
export type TafelsLevelId = `tafels.${'plain' | 'missing'}.${Table}` | `tafels.mix.${Exclude<Table, 1>}`
export type LevelId = TimeLevelId | TafelsLevelId

export type Level = {
  id: LevelId
  game: Game
  track: Track
  index: number
  title: string
  timeBudgetSeconds: number
  oddsTier: OddsTier
}

export type Figure = {
  id: string
  name: string
  rarity: Rarity
  description: string
  emoji: string
  image: string | null
}

const LEVEL_SECONDS = 180

const level = (id: LevelId, title: string, oddsTier: OddsTier): Level => {
  const [game, track, index] = id.split('.')
  return { id, game: game as Game, track: track as Track, index: Number(index), title, timeBudgetSeconds: LEVEL_SECONDS, oddsTier }
}

const TIME_LEVELS: readonly Level[] = [
  level('time.analog.1', 'Hele uren', '1-2'),
  level('time.analog.2', 'Halve uren', '1-2'),
  level('time.analog.3', 'Kwartieren', '3'),
  level('time.analog.4', 'Vijf minuten', '4'),
  level('time.analog.5', 'Elke minuut', '5'),
  level('time.digital.1', 'Uren tot 12', '1-2'),
  level('time.digital.2', 'Uren na 12', '1-2'),
  level('time.digital.3', 'Half en kwart', '3'),
  level('time.digital.4', 'Vijf minuten', '4'),
  level('time.digital.5', 'Elke minuut', '5'),
  level('time.mix.1', 'Klok bij klok', '3'),
  level('time.mix.2', 'Zet de klok', '4'),
  level('time.mix.3', 'Hoe laat is dat?', '5'),
]

const ODDS_UP: Record<OddsTier, OddsTier> = { '1-2': '3', '3': '4', '4': '5', '5': '5' }

/** Plain tables get better odds every three tables; the harder columns one tier more. */
function tafelsTier(n: number, harder: boolean): OddsTier {
  const tier: OddsTier = n <= 3 ? '1-2' : n <= 6 ? '3' : n <= 9 ? '4' : '5'
  return harder ? ODDS_UP[tier] : tier
}

const TAFELS_LEVELS: readonly Level[] = [
  ...TABLES.map((n) => level(`tafels.plain.${n}`, `Tafel van ${n}`, tafelsTier(n, false))),
  ...TABLES.map((n) => level(`tafels.missing.${n}`, `? × ${n}`, tafelsTier(n, true))),
  ...TABLES.filter((n) => n > 1).map((n) => level(`tafels.mix.${n}` as TafelsLevelId, `Mix 1 t/m ${n}`, tafelsTier(n, true))),
]

export const LEVELS: readonly Level[] = [...TIME_LEVELS, ...TAFELS_LEVELS]

export const LEVELS_BY_ID = new Map(LEVELS.map((lv) => [lv.id, lv]))

// The mixed clock track builds on the quarter-hour levels of both other tracks.
const TIME_MIX_PREREQUISITES: readonly LevelId[] = ['time.analog.3', 'time.digital.3']

function timeUnlocked(lv: Level, completed: ReadonlySet<string>): boolean {
  if (lv.index > 1) return completed.has(`time.${lv.track}.${lv.index - 1}`)
  if (lv.track === 'mix') return TIME_MIX_PREREQUISITES.every((id) => completed.has(id))
  return true
}

// Each column is a path; "? × n" follows the plain table n, and mix 1..n follows "? × n".
function tafelsUnlocked(lv: Level, completed: ReadonlySet<string>): boolean {
  const n = lv.index
  const done = (track: Track, index: number) => completed.has(`tafels.${track}.${index}`)
  switch (lv.track) {
    case 'plain':
      return n === 1 || done('plain', n - 1)
    case 'missing':
      return done('plain', n) && (n === 1 || done('missing', n - 1))
    default:
      return done('missing', n) && (n === 2 || done('mix', n - 1))
  }
}

export function isUnlocked(levelId: LevelId, completed: ReadonlySet<string>): boolean {
  const lv = LEVELS_BY_ID.get(levelId)!
  return lv.game === 'time' ? timeUnlocked(lv, completed) : tafelsUnlocked(lv, completed)
}

const figure = (id: string, name: string, rarity: Rarity, description: string, emoji: string): Figure => ({
  id,
  name,
  rarity,
  description,
  emoji,
  image: null,
})

export const FIGURES: readonly Figure[] = [
  figure('pip', 'Pip de Egel', 'gewoon', 'Een egeltje met een piepklein rugzakje', '🦔'),
  figure('lotje', 'Lotje Lieveheersbeestje', 'gewoon', 'Een lieveheersbeestje met een stippenparaplu', '🐞'),
  figure('yusuf', 'Yusuf de Bakkerbeer', 'gewoon', 'Een beer met een schort en een stapel warme msemen', '🐻'),
  figure('zina', 'Zina de Woestijnvos', 'gewoon', 'Een woestijnvosje met enorme oren en een streepjessjaal', '🦊'),
  figure('mo', 'Mo de Muis', 'gewoon', 'Een muis met een vingerhoedje als hoed', '🐭'),
  figure('kiki', 'Kiki de Kikker', 'gewoon', 'Een kikker met een kroon die veel te groot is', '🐸'),
  figure('olli', 'Olli de Uil', 'gewoon', 'Een uil met ronde brilletjes en een zakhorloge', '🦉'),
  figure('samira', 'Samira de Schildpad', 'gewoon', 'Een schildpad met een bloementuin op haar schild', '🐢'),
  figure('bo', 'Bo de Bij', 'gewoon', 'Een bij die een honingpot draagt', '🐝'),
  figure('karim', 'Karim de Kameel', 'gewoon', 'Een vrolijke kameel met een kleurrijk geweven zadel', '🐫'),
  figure('yasmina', 'Prinses Yasmina', 'zeldzaam', 'Een prinses in een jurk van jasmijnbloemen', '👸'),
  figure('klaas', 'Ridder Klaas', 'zeldzaam', 'Een kleine ridder met een houten zwaard en een grote helm', '🛡️'),
  figure('nour', 'Zeemeermin Nour', 'zeldzaam', 'Een zeemeermin met een schelpenketting die licht geeft', '🧜‍♀️'),
  figure('tijmen', 'Tovenaar Tijmen', 'zeldzaam', 'Een tovenaar met een hoed vol klokjes', '🧙'),
  figure('pompoen', 'Pompoen het Draakje', 'zeldzaam', 'Een klein oranje babydraakje', '🐉'),
  figure('luna', 'Luna de Eenhoorn', 'zeldzaam', 'Een eenhoorn met regenboogmanen', '🦄'),
  figure('koen', 'Kapitein Koen', 'zeldzaam', 'Een piratenpapegaai met een ooglapje', '🦜'),
  figure('sneeuwvlok', 'Koningin Sneeuwvlok', 'episch', 'Een ijskoningin met een sneeuwvlokstaf', '❄️'),
  figure('layla', 'Feeënkoningin Layla', 'episch', 'Een nachtfeeënkoningin met maanlichtvleugels en een lantaarn', '🧚'),
  figure('zilvervleugel', 'Zilvervleugel', 'episch', 'Een pegasus met zilveren vleugels', '🪽'),
  figure('tiktak', 'Juffrouw Tik-Tak', 'episch', 'Een opwindpop met een sleutel in haar rug', '🕰️'),
  figure('tijdfee', 'De Tijdfee', 'legendarisch', 'De fee die over alle klokken van de wereld waakt', '⏳'),
  figure('goudvuur', 'Goudvuur', 'legendarisch', 'Een gouden draak', '🐲'),
  figure('amira', 'Sterrenprinses Amira', 'legendarisch', 'Een prinses gemaakt van sterrenlicht', '🌟'),
]

export const FIGURES_BY_ID = new Map(FIGURES.map((f) => [f.id, f]))
