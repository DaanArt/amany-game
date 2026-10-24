/** Soft synthesized sound effects, so the game ships without audio files. */
export type SoundName = 'correct' | 'wrong' | 'fail' | 'pass' | 'wobble' | 'reveal'

type Note = { freq: number; at: number; length: number }

const SOUNDS: Record<SoundName, { wave: OscillatorType; notes: Note[] }> = {
  correct: { wave: 'triangle', notes: [{ freq: 660, at: 0, length: 0.12 }, { freq: 880, at: 0.1, length: 0.2 }] },
  wrong: { wave: 'sine', notes: [{ freq: 330, at: 0, length: 0.15 }, { freq: 262, at: 0.13, length: 0.25 }] },
  fail: {
    wave: 'sine',
    notes: [
      { freq: 392, at: 0, length: 0.2 },
      { freq: 330, at: 0.18, length: 0.2 },
      { freq: 262, at: 0.36, length: 0.4 },
    ],
  },
  pass: {
    wave: 'triangle',
    notes: [
      { freq: 523, at: 0, length: 0.15 },
      { freq: 659, at: 0.13, length: 0.15 },
      { freq: 784, at: 0.26, length: 0.15 },
      { freq: 1047, at: 0.39, length: 0.35 },
    ],
  },
  wobble: {
    wave: 'triangle',
    notes: [
      { freq: 196, at: 0, length: 0.1 },
      { freq: 220, at: 0.3, length: 0.1 },
      { freq: 247, at: 0.6, length: 0.1 },
      { freq: 262, at: 0.9, length: 0.1 },
    ],
  },
  reveal: {
    wave: 'sine',
    notes: [
      { freq: 784, at: 0, length: 0.12 },
      { freq: 988, at: 0.08, length: 0.12 },
      { freq: 1175, at: 0.16, length: 0.12 },
      { freq: 1568, at: 0.24, length: 0.5 },
    ],
  },
}

const MUTE_KEY = 'amany.muted'
let context: AudioContext | null = null
let muted = readMuted()

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true'
  } catch {
    return false
  }
}

export function isMuted(): boolean {
  return muted
}

export function setMuted(value: boolean): void {
  muted = value
  try {
    localStorage.setItem(MUTE_KEY, String(value))
  } catch {
    // Storage can be unavailable (private mode); muting still works for this visit.
  }
}

export function playSound(name: SoundName): void {
  if (muted || typeof AudioContext === 'undefined') return
  context ??= new AudioContext()
  const ctx = context
  if (ctx.state === 'suspended') void ctx.resume()
  const { wave, notes } = SOUNDS[name]
  for (const note of notes) {
    const start = ctx.currentTime + note.at
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = wave
    osc.frequency.value = note.freq
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.15, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + note.length + 0.05)
  }
}
