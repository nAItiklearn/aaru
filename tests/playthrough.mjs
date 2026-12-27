import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 900, height: 520 } })
const key = page.keyboard,
  press = (k) => key.press(k),
  wait = (f) => page.waitForFunction(f, null, { timeout: 40000 }),
  shot = (name) => page.screenshot({ path: 'artifacts/' + name + '.png', timeout: 15000 }),
  click = (s) => page.locator(s).first().click(),
  pause = (n) => page.waitForTimeout(n)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 500))
})
try {
  await page.addInitScript(() => localStorage.setItem('aaru.quality', '0'))
  await page.goto(process.env.URL || 'http://127.0.0.1:5188/')
  await wait(() => !document.querySelector('#play').disabled)
  const status = async () =>
    console.log(
      await page.evaluate(() => [
        window.game?.stage,
        window.walker?.x,
        window.walker?.y,
        window.walker?.z,
        document.querySelector('#hint').textContent,
        document.querySelector('#panel h2')?.textContent,
      ]),
    )
  const move = async (f) => {
    await key.down('w')
    await wait(f)
    await key.up('w')
    await pause(320)
  }
  const next = () => click('#panel .primary')
  await shot('title7')
  await click('#play')
  await pause(1200)
  await shot('scene7')
  await press('Space')
  await pause(500)
  await shot('oru7')
  await status()
  await move(() => walker.x < -1.2)
  await press('e')
  await pause(500)
  await status()
  await shot('talk7')
  await next()
  await press('m')
  await pause(500)
  await shot('map7')
  await press('m')
  await press('b')
  await pause(400)
  await shot('shop7')
  await click('#panel button')
  await press('b')
  await move(() => walker.x > 5)
  await press('e')
  await pause(400)
  await status()
  await shot('run7')
  await key.down('w')
  await wait(() => walker.x >= 17.6)
  await press('Space')
  await wait(() => walker.x >= 28.7 || !document.querySelector('#meter').textContent)
  await key.up('w')
  await status()
  await press('e')
  await wait(() => game.stage === 2)
  await pause(500)
  await shot('return6')
  await press('r')
  await press('e')
  await next()
  await next()
  await press('r')
  await press('e')
  await shot('bells6')
  for (const k of '312') await press(k)
  await wait(() => game.stage === 4)
  const north = async (z) => {
    await key.down('Shift')
    await key.down('w')
    await page.waitForFunction((z) => walker.z <= z, z, { timeout: 120000 })
    await key.up('w')
    await key.up('Shift')
    await status()
  }
  await north(-42)
  await next()
  const stopWheel = async () => {
    await wait(() => {
      const x = parseFloat(document.querySelector('#meter em')?.style.left)
      return x >= 71 && x <= 75
    })
    await press('e')
    await next()
  }
  await north(-131)
  await shot('mill6')
  await stopWheel()
  await north(-259)
  await shot('glass6')
  await press('1')
  await press('2')
  await next()
  await north(-383)
  await press('e')
  await shot('ice6')
  await key.down('Shift')
  await key.down('w')
  for (let i = 0; i < 4; i++) {
    await page.waitForFunction((z) => walker.z <= z, -388 - i * 10)
    await key.down('f')
    await page.waitForFunction((z) => walker.z <= z || game.stage === 8, -392.2 - i * 10)
    await key.up('f')
  }
  await key.up('w')
  await key.up('Shift')
  await next()
  await north(-513)
  await shot('sun6')
  await stopWheel()
  for (const k of '213') await press(k)
  await shot('decision6')
  await next()
  await next()
  await pause(600)
  await shot('end6')
  await status()
  await press('Space')
  await north(-3)
  await key.down('a')
  await wait(() => walker.x < -2)
  await key.up('a')
  await press('e')
  await wait(() => game.read)
  await shot('letter6')
  await page.reload()
  await wait(() => !document.querySelector('#play').disabled)
  await wait(() => game.read && game.ending === 'warning' && game.owned.includes(0))
  if (errors.length) throw Error(errors.join(';'))
} catch (e) {
  await shot('failure')
  console.log(
    await page.evaluate(() => [
      document.body.innerText.slice(-350),
      window.walker?.x,
      window.walker?.y,
      window.walker?.z,
      window.game?.stage,
    ]),
  )
  throw e
} finally {
  await browser.close()
}
