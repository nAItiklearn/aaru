import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Echo } from '../src/echo.ts'
test('replay after error, checkpoint phrases and reverse the last echo', () => {
  const echo = new Echo()
  let time = 0
  echo.start(0)
  assert.equal(echo.hit(1, 0), 'wait')
  function listen() {
    const heard = []
    while (echo.phase !== 'answer' && time < 60) {
      const n = echo.update(++time)
      if (n) heard.push(n)
    }
    assert.ok(heard.length)
    return heard
  }
  listen()
  assert.equal(echo.hit(2, time), 'miss')
  for (const sequence of [
    [1, 3],
    [2, 1, 3],
    [3, 1, 2, 1],
  ]) {
    assert.deepEqual(listen(), sequence)
    for (const n of echo.reverse ? sequence.reverse() : sequence) echo.hit(n, time)
  }
  assert.equal(echo.complete, true)
  assert.equal(echo.hit(2, time), 'wait')
})
