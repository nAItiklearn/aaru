import { terrain, surface, biome } from './world.ts'
export const size = 32
// Each column is solid. Sweep coplanar tops into rectangles and exposed cliff
// intervals into runs. Look through chunk boundaries for both culling and AO.
export function meshChunk(X: number, Z: number) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    shades: number[] = [],
    tiles: number[] = []
  function face(
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    w: number,
    h: number,
    tile: number,
    top = false,
  ) {
    const start = positions.length / 3
    for (const [u, v] of [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ]) {
      const px = x + dx * u + (top ? v : 0),
        py = y + (top ? 0 : v),
        pz = z + dz * u
      positions.push(px, py, pz)
      uv.push(u, v)
      tiles.push(tile)
      let shade = 1
      if (top) {
        const walls =
          Number(terrain(px - 1, pz) > py) +
          Number(terrain(px, pz - 1) > py) +
          Number(terrain(px, pz) > py) +
          Number(terrain(px - 1, pz - 1) > py)
        shade = 1 - 0.15 * walls
      } else shade = v === 0 ? 0.64 : 1
      shades.push(shade)
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  const mask = new Int32Array(size * size)
  for (let i = 0; i < mask.length; i++) {
    const x = X + (i % size),
      z = Z + (i >> 5)
    mask[i] = terrain(x, z) * 16 + surface(x, z)
  }
  for (let i = 0; i < mask.length; i++) {
    const value = mask[i]
    if (!value) continue
    let w = 1,
      h = 1
    while ((i % size) + w < size && mask[i + w] === value) w++
    rows: while (i + h * size < mask.length) {
      for (let j = 0; j < w; j++) if (mask[i + j + h * size] !== value) break rows
      h++
    }
    for (let j = 0; j < h; j++) mask.fill(0, i + j * size, i + j * size + w)
    face(X + (i % size), value >> 4, Z + (i >> 5), 0, 1, h, w, value % 16, true)
  }
  for (const [nx, nz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const dx = nz,
      dz = -nx
    for (let row = 0; row < size; row++) {
      let x = X + (nx ? row : dx < 0 ? size - 1 : 0),
        z = Z + (nz ? row : dz < 0 ? size - 1 : 0)
      for (let u = 0; u < size; ) {
        const top = terrain(x, z),
          bottom = terrain(x + nx, z + nz)
        let w = 1
        if (top > bottom) {
          while (
            u + w < size &&
            terrain(x + w * dx, z + w * dz) === top &&
            terrain(x + w * dx + nx, z + w * dz + nz) === bottom
          )
            w++
          face(
            x + Number(nx > 0 || dx < 0),
            bottom,
            z + Number(nz > 0 || dz < 0),
            dx,
            dz,
            w,
            top - bottom,
            top <= 5 ? 5 : 7 + biome(z),
          )
        }
        u += w
        x += dx * w
        z += dz * w
      }
    }
  }
  return {
    positions: new Float32Array(positions),
    uv: new Float32Array(uv),
    indices: new Uint32Array(indices),
    shades: new Float32Array(shades),
    tiles: new Uint8Array(tiles),
  }
}
