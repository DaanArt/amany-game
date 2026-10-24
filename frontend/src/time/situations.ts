/** Everyday sentences for the "Hoe laat is dat?" level; {t} becomes a spoken time. */
export type Situation = { text: string; fromHour: number; toHour: number }

export const SITUATIONS: Situation[] = [
  { text: 'De school begint om {t}.', fromHour: 8, toHour: 8 },
  { text: 'School gaat uit om {t}.', fromHour: 14, toHour: 15 },
  { text: 'Het ontbijt is om {t}.', fromHour: 7, toHour: 8 },
  { text: 'De zwemles begint om {t}.', fromHour: 9, toHour: 11 },
  { text: 'Opa en oma komen om {t}.', fromHour: 13, toHour: 16 },
  { text: 'We eten om {t}.', fromHour: 17, toHour: 18 },
  { text: 'De film begint om {t}.', fromHour: 19, toHour: 20 },
  { text: 'Amany gaat naar bed om {t}.', fromHour: 19, toHour: 20 },
]
