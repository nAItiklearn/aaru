import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, brake, buy, pad, restore, turn, unlock, journal } from '../src/campaign.ts'
import { Walker } from '../src/walker.ts'
test('both letters and both endings persist without repeat rewards', () => {
  for (const sold of [true, false])
    for (const ending of ['house', 'warning']) {
      const g = restore(null)
      assert.equal(buy(g, 0), false)
      for (let stage = 0; stage < 11; stage++) {
        if (stage === 2) g.sold = sold
        if (stage === 10) g.ending = ending
        advance(g, stage)
        assert.equal(advance(g, stage), 0)
      }
      assert.equal(g.marks, sold ? 124 : 112)
      assert.equal(journal(g).length, 12)
      assert.equal(unlock(g.stage), 4)
      for (let i = 0; i < 5; i++) {
        assert.equal(buy(g, i), true)
        assert.equal(buy(g, i), false)
      }
      assert.deepEqual(restore(JSON.stringify(g)), g)
    }
  assert.deepEqual(restore('{'), restore(null))
})
test('brake anticipates coast, final index has less tolerance and mirrors rotate in pairs', () => {
  assert.ok(brake(0.75, true))
  assert.ok(brake(0.68, false))
  assert.ok(!brake(0.68, true))
  assert.ok(!brake(0, false))
  const rings = [2, 1, 2]
  assert.equal(turn(rings, 0), false)
  assert.deepEqual(rings, [0, 2, 2])
  assert.equal(turn(rings, 1), true)
})
test('floodway needs a jump and works with either pair of boots', () => {
  for (const boots of [false, true])
    for (const jump of [false, true]) {
      const p = new Walker((x, z) => (x <= 9 || pad(x, z) ? 7 : 3.65))
      p.reset(7, -4)
      p.yaw = -Math.PI / 2
      p.boots = boots
      p.keys.add('KeyW')
      p.keys.add('ShiftLeft')
      for (let i = 0; i < 400 && p.x < 29; i++) {
        if (jump && p.x >= 17 && p.x < 17.1) p.buffer = 0.15
        p.step(1 / 120)
      }
      assert.equal(p.x >= 29, jump)
    }
})
