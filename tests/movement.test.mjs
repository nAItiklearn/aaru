import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Walker } from '../src/walker.ts'
test('stair ascent, cliff collision and return', () => {
  const p = new Walker((_, z) => (z < 34 ? 8 : z < 38 ? 1 : 0))
  p.keys.add('KeyW')
  for (let i = 0; i < 240; i++) p.step(1 / 120)
  assert.equal(p.y, 1)
  assert.ok(p.z >= 34.28 && p.z < 34.4)
  p.keys.clear()
  p.keys.add('KeyS')
  for (let i = 0; i < 200; i++) p.step(1 / 120)
  assert.equal(p.y, 0)
})
test('jump, land and stop without drift', () => {
  const p = new Walker(() => 2)
  p.buffer = 0.12
  for (let i = 0; i < 40; i++) p.step(1 / 120)
  assert.ok(p.y > 3.4)
  for (let i = 0; i < 240; i++) p.step(1 / 120)
  assert.equal(p.y, 2)
  assert.equal(p.z, 40)
})
