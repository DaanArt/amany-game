import type { LevelId } from '../time/questions'

export type Rarity = 'gewoon' | 'zeldzaam' | 'episch' | 'legendarisch'
export const RARITIES: readonly Rarity[] = ['gewoon', 'zeldzaam', 'episch', 'legendarisch']

export type Track = 'analog' | 'digital' | 'mix'
export type OddsTier = '1-2' | '3' | '4' | '5'

export type Level = {
  id: LevelId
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

const level = (id: LevelId, title: string, timeBudgetSeconds: number, oddsTier: OddsTier): Level => {
  const [, track, index] = id.split('.')
  return { id, track: track as Track, index: Number(index), title, timeBudgetSeconds, oddsTier }
}

export const LEVELS: readonly Level[] = [
  level('time.analog.1', 'Hele uren', 120, '1-2'),
  level('time.analog.2', 'Halve uren', 120, '1-2'),
  level('time.analog.3', 'Kwartieren', 110, '3'),
  level('time.analog.4', 'Vijf minuten', 100, '4'),
  level('time.analog.5', 'Elke minuut', 100, '5'),
  level('time.digital.1', 'Uren tot 12', 120, '1-2'),
  level('time.digital.2', 'Uren na 12', 120, '1-2'),
  level('time.digital.3', 'Half en kwart', 110, '3'),
  level('time.digital.4', 'Vijf minuten', 100, '4'),
  level('time.digital.5', 'Elke minuut', 100, '5'),
  level('time.mix.1', 'Klok bij klok', 110, '3'),
  level('time.mix.2', 'Zet de klok', 120, '4'),
  level('time.mix.3', 'Hoe laat is dat?', 100, '5'),
]

export const LEVELS_BY_ID = new Map(LEVELS.map((lv) => [lv.id, lv]))

// The mixed track builds on the quarter-hour levels of both other tracks.
const MIX_PREREQUISITES: readonly LevelId[] = ['time.analog.3', 'time.digital.3']

export function isUnlocked(levelId: LevelId, completed: ReadonlySet<string>): boolean {
  const lv = LEVELS_BY_ID.get(levelId)!
  if (lv.index > 1) return completed.has(`time.${lv.track}.${lv.index - 1}`)
  if (lv.track === 'mix') return MIX_PREREQUISITES.every((id) => completed.has(id))
  return true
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
