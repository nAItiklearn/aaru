import { test } from 'node:test'
import assert from 'node:assert/strict'
import { meshChunk } from '../src/mesher.ts'
test('greedy tops cover a chunk exactly with fewer quads', () => {
  const { positions: p, indices } = meshChunk(0, 0)
  let tops = 0,
    area = 0
  for (let i = 0; i < p.length; i += 12) {
    if (p[i + 1] === p[i + 7]) {
      tops++
      area += (p[i + 6] - p[i]) * (p[i + 8] - p[i + 2])
    }
  }
  assert.equal(area, 1024)
  assert.ok(tops < 800)
  assert.equal(indices.length, p.length / 2)
})
