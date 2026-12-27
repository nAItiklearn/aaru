import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Walker } from '../src/walker.ts'
import { walkHeight, terrain, biome, falls } from '../src/world.ts'
test('continuous northbound route through all regions and back', () => {
  const p = new Walker((x, z) => walkHeight(x, z, true))
  const regions = new Set()
  for (const key of ['KeyW', 'KeyS']) {
    p.keys.clear()
    p.keys.add(key)
    p.keys.add('ShiftLeft')
    for (let i = 0; i < 9100; i++) {
      p.step(1 / 120)
      regions.add(biome(p.z))
      assert.ok(Number.isFinite(p.eye) && p.y >= terrain(p.x, p.z))
    }
    assert.ok(key === 'KeyW' ? p.z < -570 : p.z > 60)
  }
  assert.equal(regions.size, 5)
})
test('lock the crossing until restoration and seat every waterfall on rock', () => {
  assert.equal(walkHeight(0, -17, false), Infinity)
  assert.equal(walkHeight(0, -17, true), 7)
  for (const f of falls) assert.equal(terrain(f.x, f.z - 1), f.y)
})
