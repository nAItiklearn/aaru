export const names = ['Bellwater Hollow', 'Saffron Steps', 'Glassmere', 'Rime Choir', 'Sunreturn']
export const biome = (z: number) => Math.max(0, Math.min(4, Math.floor((64 - z - 0.0001) / 128)))
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, x: number) => a + (b - a) * x
function hash(x: number, z: number) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function noise(x: number, z: number, scale: number) {
  x /= scale
  z /= scale
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(x - i),
    v = smooth(z - j)
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}
export const falls = names.flatMap((_, i) => {
  const x = [23, -31, 32, -22, 21][i],
    z = -31 - 128 * i,
    y = [27, 19, 23, 36, 29][i]
  return [
    { x, z, y, width: 5 },
    { x: x + 6, z: z - 2, y: y + 3, width: 2 },
  ]
})
const heights = new Uint8Array(192 * 640)
const index = (x: number, z: number) => (Math.floor(z) + 576) * 192 + Math.floor(x) + 96
export const inside = (x: number, z: number) => x >= -96 && x < 96 && z >= -576 && z < 64
export const terrain = (x: number, z: number) => (inside(x, z) ? heights[index(x, z)] : 0)
export const bridge = (x: number, z: number) => Math.abs(x) < 2 && z < -16 && z >= -40
export const walkHeight = (x: number, z: number, open: boolean) => {
  if (!inside(x, z) || (!open && z < -16)) return Infinity
  return bridge(x, z) ? 7 : Math.max(3.65, terrain(x, z))
}
export const trail = (z: number) => Math.sin(z * 0.109) * Math.min(7, Math.abs(z) * 0.06)
export function clear(x: number, z: number) {
  const local = z + 128 * biome(z)
  return (
    (z < 6 && z > -15 && x > -22 && x < 34) ||
    (z > -50 && z < -26 && x < -12 && x > -40) ||
    (z > -142 && z < -130 && Math.abs(x) < 9) ||
    Math.abs(x - trail(z)) < 1.6 ||
    Math.abs(x) < 1.1 ||
    (Math.abs(x) < 10 && local < 0 && local > -18) ||
    (Math.abs(x) < 6 && Math.abs(local + 43) < 5) ||
    falls.some((f) => Math.abs(f.x - x) < f.width * 0.5 + 1 && Math.abs(f.z - z) < 5)
  )
}
function sculpt(x: number, z: number) {
  const b = biome(z),
    d = z + 128 * b,
    a = Math.abs(x),
    n = noise(x, z, 19),
    r = noise(x, z, 6)
  const along = d > 0 ? d / 64 : d < -47 ? (-47 - d) / 17 : 0
  const pass = 7 + 9 * clamp(along) + (d > 0 ? Math.sin((d * Math.PI) / 64) * [11, 8, 13, 9, 12][b] : 0)
  const ridge = Math.max(0, a - 15 + 12 * Math.sin(z * 0.057 + x * 0.08))
  let h = pass + (n - 0.56) * 13 + (r - 0.5) * 4 + ridge * (0.28 + 0.65 * noise(x, z, 36))
  if (b === 1) h += Math.floor(n * 4) * 5 - 5
  if (b === 2) h -= 4 + 6 * Math.cos(x * 0.15)
  if (b === 3) h += ridge * 0.26 + 8 * Math.abs(Math.sin(x * 0.15))
  if (b === 4) h += 6 * Math.cos(Math.hypot(x, d) * 0.2)
  const lake = Math.hypot(
    (x - [14, -18, 10, -9, 14][b]) / [23, 20, 37, 18, 26][b],
    (d + 15) / [28, 20, 32, 25, 23][b],
  )
  h = lerp(1 + 2 * r, h, smooth(clamp((lake - 0.64) * 1.65)))
  for (const f of falls.slice(b * 2, b * 2 + 2)) {
    const dx = Math.max(0, Math.abs(f.x - x) - f.width / 2 - 0.6)
    if (z < f.z) h = lerp(h, f.y, clamp(1 - Math.hypot(dx, Math.max(0, f.z - z - 3)) / 9))
    else h = lerp(h, 2, clamp(1 - Math.hypot(dx, z - f.z) / 9))
  }
  const plaza = d >= -16 && d < 0
  const road = Math.min(a - 2.2, Math.abs(x - trail(z)) - 2.5)
  h = lerp(h, pass, smooth(clamp(1 - (plaza ? a - 9 : road) / 9)))
  if (b === 0 && x > 6 && z > 0 && z < 29)
    h = lerp(h, Math.max(2, h - 7), smooth(clamp((x - 6) / 11)) * Math.sin((z * Math.PI) / 29))
  if (b === 0 && z < -16 && z >= -40) h = lerp(h, 2, smooth(clamp((14 - a) / 8)))
  // Steps cut into both banks let a swimmer climb out beside the bridge.
  if (b === 0 && a > 2 && a < 7 && z < -16 && z >= -40) {
    const step = Math.floor(Math.min(-16 - z, z + 40))
    if (step <= 3) h = 6 - step
  }
  for (const f of falls.slice(b * 2, b * 2 + 2)) {
    if (Math.abs(x - f.x) <= f.width / 2 + 0.5 && z >= f.z - 3 && z < f.z) h = f.y
  }
  if (b === 0) {
    // Dock, swimming channel and dry approaches. Never leave a submerged trunk.
    if (x < 0 && x >= -15 && z >= -10 && z <= 0) h = 7
    if (x > 0 && x <= 9 && z >= -9 && z <= 1) h = 7
    if (x > 9 && x < 32 && z >= -15 && z < 4) h = 2 + Math.floor(r * 2)
    if (x > 9 && x < 13 && z >= -9 && z < 2) h = 6 - Math.floor(x - 9)
    if (x > 9 && x < 32 && z >= 4 && z < 8) h = Math.min(h, 4 + Math.floor(z - 4))
    if (x > 2 && x < 7 && z >= -3 && z < 2) h = 7
  }
  return Math.max(1, Math.min(105, Math.round(h)))
}
for (let z = -576; z < 64; z++)
  for (let x = -96; x < 96; x++) heights[index(x, z)] = sculpt(x + 0.5, z + 0.5)
export function surface(x: number, z: number) {
  const b = biome(z),
    h = terrain(x, z)
  if (h <= 5) return 5
  if (Math.abs(x + 0.5 - trail(z)) < 0.96 + noise(x, z, 3) * 0.64) return 6
  if (h > 44 + noise(x, z, 12) * 12) return 3
  if (h > 25 && noise(x, z, 11) < 0.42) return 7 + b
  return b
}
