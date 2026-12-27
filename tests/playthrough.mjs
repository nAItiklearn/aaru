import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.goto(process.env.AARU_URL || 'http://127.0.0.1:4188/')
  const wait = (ms) => page.waitForTimeout(ms)
  const shot = async (name) => {
    await page.screenshot({ path: 'artifacts/' + name + '.png', timeout: 30000 })
  }
  await page.waitForFunction(() => !document.querySelector('#play').disabled, null, { timeout: 45000 })
  await wait(600)
  await shot('menu')
  const press = (key) => page.keyboard.press(key)
  const begin = () => page.locator('#play').click()
  const until = async (fn) => {
    try {
      await page.waitForFunction(fn, null, { timeout: 14000 })
    } catch (e) {
      console.log(await page.locator('#ui').innerText(), errors)
      await shot('stuck')
      throw e
    }
  }
  const answer = () => until(() => document.getElementById('hint').innerText.includes('1 2 3'))
  const respond = async (str) => {
    await answer()
    for (let k of str) {
      await press(k)
      await wait(180)
    }
  }
  await begin()
  await wait(500)
  await shot('start')
  await page.keyboard.down('w')
  await until(() => document.getElementById('hint').innerText.includes('Listen'))
  await page.keyboard.up('w')
  await press('e')
  await wait(920)
  await shot('cue')
  await respond('2')
  await shot('retry')
  await respond('13')
  await page.reload()
  await until(() => !document.getElementById('play').disabled)
  await begin()
  await press('e')
  await respond('213')
  await answer()
  await shot('answer')
  await respond('1213')
  await shot('rise')
  await wait(900)
  await shot('rise2')
  await wait(1500)
  await shot('bridge')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await until(() => document.getElementById('mode').innerText.toLowerCase().includes('restored'))
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await shot('complete')
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('aaru.bellwater.1')))
  if (save.stage !== 3 || !save.crossed) throw Error('Missing completion save')
  await press('p')
  await shot('paused')
  await page.locator('#switch').click()
  await wait(600)
  await shot('free')
  console.log('Restored Bellwater, reloaded a checkpoint and switched to exploration.', errors)
  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
