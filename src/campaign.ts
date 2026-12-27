export const chapters = [
  'The boat that came back',
  'A debt of wind',
  'The second sky',
  'Under the ribs',
  'Last passage',
]
export const stops = [
  [-5, -4, 'Oru’s striped stall', 'Ask Oru who’s trapped on the boat'],
  [7, -4, 'Floodway', 'Start the crossing at the gold pad'],
  [8, -6, 'Linn’s skiff', 'Meet the passenger on the west bank'],
  [0, -5, 'Bell tower', 'Ring the bells using the letter'],
  [0, -43, 'North arch', 'Cross the rising bridge'],
  [0, -133, 'Saffron mill', 'Follow the trail north to Sava'],
  [0, -261, 'Glassmere', 'Align the three mirrors'],
  [0, -384, 'Rime Choir', 'Arm the fork at the ice arches'],
  [0, -515, 'Sunreturn', 'Stop the sun ring at the brass index'],
  [0, -515, 'Sunreturn', 'Answer the first bells in reverse'],
  [0, -515, 'Last passage', 'Choose what travels upstream'],
  [-5, -4, 'Oru’s counter', 'Read the parcel left on the counter'],
] as const
export const inventory = [
  ['Reed boots', 8, 'Run 22% faster.'],
  ['Long wick', 12, 'Four extra seconds on the floodway.'],
  ['Survey glass', 16, 'Hold Z to zoom in on distant landmarks.'],
  ['Sunset lens', 20, 'Press T to hold or release golden hour.'],
  ['Pilot’s chart', 32, 'Travel to any discovered region from the map.'],
] as const
export type Save = {
  stage: number
  marks: number
  owned: number[]
  sold: boolean
  ending: string
  chest: boolean
  best: number
  record: boolean
  read: boolean
}
export function restore(raw: string | null): Save {
  const fresh: Save = {
    stage: 0,
    marks: 0,
    owned: [],
    sold: false,
    ending: '',
    chest: false,
    best: 0,
    record: false,
    read: false,
  }
  try {
    const s = JSON.parse(raw || 'null')
    if (
      s &&
      Number.isInteger(s.stage) &&
      s.stage >= 0 &&
      s.stage <= 11 &&
      Number.isInteger(s.marks) &&
      s.marks >= 0 &&
      s.marks <= 133 &&
      Array.isArray(s.owned) &&
      s.owned.every((i: number) => Number.isInteger(i) && inventory[i]) &&
      ['', 'house', 'warning'].includes(s.ending) &&
      Number.isFinite(s.best) &&
      s.best >= 0
    )
      return { ...fresh, ...s }
  } catch {}
  return fresh
}
export function buy(s: Save, i: number) {
  const item = inventory[i]
  if (!item || s.stage === 0 || s.owned.includes(i) || s.marks < item[1]) return false
  s.marks -= item[1]
  s.owned.push(i)
  return true
}
export function advance(s: Save, from: number) {
  if (s.stage !== from || from >= 11) return 0
  const reward = [8, 14, s.sold ? 12 : 0, 0, 18, 20, 24, 28, 0, 0, 0][from]
  s.marks += reward
  s.stage++
  return reward
}
export function unlock(stage: number) {
  return Math.max(0, Math.min(4, stage - 4))
}
export function turn(rings: number[], index: number) {
  for (const i of [index, (index + 1) % 3]) rings[i] = (rings[i] + 1) % 3
  return rings.every((v) => v === 0)
}
export function brake(angle: number, final: boolean) {
  const stop = (angle + 0.25) % 1
  return Math.min(stop, 1 - stop) < (final ? 0.052 : 0.09)
}
export function pad(x: number, z: number) {
  return (
    (Math.abs(z + 4) <= 1.8 && ((x >= 8.75 && x <= 19.25) || (x >= 21.25 && x <= 31.75))) ||
    (Math.abs(z + 7) <= 1.8 && Math.abs(x - 18) <= 1.75)
  )
}
export function clue(s: Save) {
  return s.sold
    ? 'Oru’s copy • Third bell. First bell. Second bell. I sold the letter once. I still hear her asking.'
    : 'Linn • Mum stood under the highest number, walked down to the lowest, then went back up one step.'
}
export function journal(s: Save) {
  const entries = [
    'Mira called on the wire. A ferry came back without a pilot. Someone is trapped inside.',
    'Oru fronted me 8 marks. The east release opens the tow line. Jump the broken span. A coffer sits off the third stone.',
    'A child wiped a circle in the glass. She knew my fork. She said I would be younger this time.',
    clue(s),
    'The causeway rose. Five towers. Six reflections. Someone under the river asked for passage.',
    'Two knocks answered my fork. The windmill turned backwards.',
    'Sava’s ledger • Lowbank. Forty homes, thirty-nine evacuated. ' +
      (s.sold
        ? 'Linn made me read the missing name aloud.'
        : 'Linn told me the street was called Lily Row.'),
    'The lens showed a woman at the tiller. Mira sent the letter. Who sent the boat?',
    'The pilot wears Linn’s scarf. She is Linn, after a lifetime trying to save one house.',
    'Aaru can carry one thing upstream from tomorrow. Reverse the three bells that raised the bridge.',
    'One passage remains. I have to choose which version of us gets home.',
    s.ending === 'house'
      ? 'Lowbank’s last house came home. The five valleys must share the water.'
      : 'The warning reached the council. The orchard dried up. Lowbank survived.',
  ]
  return entries.slice(0, s.stage + 1)
}
