import { biome, clear, falls, inside, names, noise, terrain, trail } from './world'

type Point = { x: number; z: number }
type Place = Point & { name: string }
const ports: Place[] = [
  { name: 'Bell tower', x: 0, z: -12 },
  { name: 'Sava’s mill', x: -5, z: -141 },
  { name: 'Observatory', x: 0, z: -269 },
  { name: 'Ice arches', x: 0, z: -391 },
  { name: 'Solar ring', x: 0, z: -525 },
]
const cove: Place[] = [
  { name: 'Oru’s stall', x: -8, z: -5 },
  { name: 'Launch', x: 7, z: -4 },
  { name: 'Release', x: 30, z: -4 },
  { name: 'North arch', x: 0, z: -43 },
]
const limit = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max))
const distance = (a: Point, b: Point) => Math.round(Math.hypot(a.x - b.x, a.z - b.z))

// Relief and the inked high ground follow the same cell grid as collision.
// Cache the chart without symbols so markers stay crisp at all zooms.
let chart: HTMLCanvasElement | undefined
function relief() {
  if (chart) return chart
  const paper = document.createElement('canvas')
  paper.width = 192 * 4
  paper.height = 640 * 4
  const c = paper.getContext('2d')!
  c.scale(4, 4)
  const colours = [
    [145, 172, 106],
    [212, 153, 83],
    [108, 163, 152],
    [191, 206, 211],
    [202, 152, 132],
  ]
  let seed = 53
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let z = -576; z < 64; z++) {
    const region = biome(z)
    for (let x = -96; x < 96; x++) {
      const h = terrain(x, z)
      const u = x + 96,
        v = z + 576
      const west = terrain(x - 1, z),
        north = terrain(x, z - 1)
      const slope = limit(h * 2 - west - north, -3, 3)
      const ink = north > 0 && Math.floor(north / 5) !== Math.floor(h / 5) ? -0.12 : 0
      const light = 0.95 + ink + 0.11 * slope + rand() * 0.07 - 0.002 * h + 0.15 * noise(x, z, 9)
      const [r, g, b] =
        h < 5
          ? [36 + 13 * h, 91 + 21 * h, 102 + 18 * h]
          : h === 5
            ? [234, 209, 150]
            : h > 40
              ? [205, 194, 165]
              : colours[region]
      c.fillStyle = 'rgb(' + [r, g, b].map((n) => Math.round(n * light)).join(',') + ')'
      c.fillRect(u, v, 1, 1)
      if (h < 5 && rand() < 0.1) {
        c.fillStyle = '#ddf8d46e'
        c.fillRect(u, v + 0.5, 1, 0.19)
      }
    }
  }
  for (let z = -574; z < 62; z += 2) {
    for (let x = -94; x < 94; x += 2) {
      const h = terrain(x, z),
        u = x + 96 + rand(),
        v = z + 576 + rand()
      if (h > 34 && rand() < 0.125) {
        c.fillStyle = '#4c41366b'
        c.beginPath()
        c.moveTo(u - 1.7, v)
        c.lineTo(u, v - 2.8)
        c.lineTo(u + 1.8, v)
        c.fill()
        c.fillStyle = '#fff3d1ae'
        c.beginPath()
        c.moveTo(u - 1.7, v)
        c.lineTo(u, v - 2.8)
        c.lineTo(u, v - 0.5)
        c.fill()
      } else if (h > 5 && h < 30 && !clear(x, z) && rand() < noise(x, z, 15) * 0.46) {
        c.fillStyle = '#143f36a8'
        c.beginPath()
        c.moveTo(u - 0.85, v)
        c.lineTo(u, v - 1.85)
        c.lineTo(u + 0.85, v)
        c.fill()
        c.fillRect(u - 0.18, v - 0.2, 0.36, 0.65)
      }
    }
  }
  chart = paper
  return chart
}

const css = `
.aaru-atlas{height:100%;width:100%;display:grid;grid-template-columns: minmax(0,1fr) min(31%,290px);text-align:left;pointer-events:auto;background:#132e30;border:1px solid #c79c5e;box-sizing:border-box;color:#fff6da;font:14px/1.4 system-ui,sans-serif;overflow:hidden;text-shadow:none}
.aaru-atlas .sheet{position:relative;min-width:0;min-height:0;overflow:hidden;background:#1d3c3a}
.aaru-atlas canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
.aaru-atlas .sheet:after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 25px #1a221aa0;pointer-events:none}
.aaru-atlas aside{padding:18px 14px;background:linear-gradient(150deg,#24433e,#102328);border-left:2px solid #a48150;overflow:auto;scrollbar-width:thin}
.aaru-atlas strong{display:block;font:normal 25px Georgia,serif;margin-bottom:8px}
.aaru-atlas .eyebrow{color:#f3cd8e;text-transform:uppercase;font:bold 10px system-ui,sans-serif;letter-spacing:.16em;margin:0 0 6px}
.aaru-atlas button{display:block;position:static;width:100%;border:0;border-radius:0;padding:9px;color:#f5eacf;font:600 13px/1.3 system-ui,sans-serif;background:#1023258f;box-shadow:none;text-align:left;letter-spacing:0;text-shadow:none;min-height:36px}
.aaru-atlas button:before,.aaru-atlas button:after{display:none}
.aaru-atlas button:hover,.aaru-atlas button:focus-visible{outline:1px solid #ffecad;filter:none;background:#365a51}
.aaru-atlas button[aria-pressed=true]{color:#ffe09a;background:#386157;box-shadow:inset 3px 0 #f5cf80}
.aaru-atlas button:disabled{opacity:.56;cursor:default}
.aaru-atlas .row{display:flex;gap:5px;margin-top:6px;flex-wrap:wrap}
.aaru-atlas .row button{flex:1;text-align:center}
.aaru-atlas .ports{display:grid;gap:2px;margin:13px 0}
.aaru-atlas .ports button{display:flex;align-items:center;gap:8px}
.aaru-atlas .ports span{color:#ddb677;font:bold 14px Georgia,serif;width:23px;text-align:center}
.aaru-atlas .ports i{margin-left:auto;font:11px system-ui,sans-serif;color:#e4cc9b}
.aaru-atlas .tools{position:absolute;bottom:13px;right:13px;display:flex;gap:3px;z-index:1}
.aaru-atlas .tools button{font:bold 22px Georgia,serif;background:#122e2ee6;min-width:41px;min-height:41px;padding:5px;text-align:center;color:#ffe3ac}
.aaru-atlas .details{padding-top:11px;border-top:1px solid #aa8b5d89}
.aaru-atlas .details div{margin-bottom:7px}
.aaru-atlas .details button{background:#d6b576;text-align:center;color:#16302c}
.aaru-atlas .details button:hover{background:#ffe2a4}
.aaru-atlas .help{font-size:12px;color:#c9d8c9;margin-top:10px}
@media(max-width:730px){
.aaru-atlas{grid-template-columns:1fr;grid-template-rows:55% 45%}
.aaru-atlas aside{padding:10px;border-left:0;border-top:1px solid #c79c5e}
.aaru-atlas strong,.aaru-atlas .eyebrow{display:none}
.aaru-atlas .ports{display:flex;overflow-x:auto;gap:4px;margin:7px 0}
.aaru-atlas .ports button{width:max-content;flex:none}
.aaru-atlas .details{padding-top:4px}
}
`

export function atlas(
  container: HTMLElement,
  player: Point & { yaw: number },
  target: Place,
  unlocked: number,
  canTravel: boolean,
  travel: (index: number) => void,
  pin: (x: number, z: number) => void,
  ending: string,
) {
  container.innerHTML = `<div class="aaru-atlas">
    <style>${css}</style>
    <div class="sheet">
      <canvas tabindex="0" aria-label="Map of Aaru. Arrow keys pan. Plus and minus zoom. Enter marks the centre."></canvas>
      <div class="tools">
        <button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button>
      </div>
    </div>
    <aside>
      <div class="eyebrow">Aaru &nbsp; / &nbsp; North ↑</div><strong>River chart</strong>
      <button class="mission"></button>
      <div class="row"><button>Find me</button><button>Show route</button></div>
      <div class="ports"></div>
      <div class="details"><div aria-live="polite"></div><button>Set waypoint</button></div>
      <div class="row"><button class="sail"></button></div>
      <div class="help">Drag to pan. Scroll to zoom. Pick a landmark or any point to mark it.</div>
    </aside>
  </div>`
  const root = container.firstElementChild!
  const canvas = root.querySelector('canvas')!
  const context = canvas.getContext('2d')!
  const image = relief()
  const places = [
    ...ports,
    ...cove,
    ...falls.filter((_, i) => !(i % 2)).map((f) => ({ ...f, name: 'Falls' })),
  ]
  if (ending) places.push({ x: -13, z: -21, name: 'Lowbank' })
  const buttons = root.querySelectorAll('button')
  const [minus, plus, mission, locate, route, mark, sail] = buttons
  const caption = root.querySelector('.details div')!
  let w = 0,
    h = 0,
    scale = 1,
    focusX = 0,
    focusZ = 0
  let selected: Place = target
  const rows = names.map((name, i) => {
    const row = document.createElement('button')
    row.innerHTML =
      '<span>' +
      ['I', 'II', 'III', 'IV', 'V'][i] +
      '</span>' +
      name +
      '<i>' +
      (i <= unlocked ? '◆' : '◇') +
      '</i>'
    row.onclick = () => select(ports[i], true)
    root.querySelector('.ports')!.append(row)
    return row
  })
  mission.textContent = '◆  ' + target.name + '  ·  ' + distance(player, target) + ' m'
  const X = (x: number) => w / 2 + (x - focusX) * scale
  const Z = (z: number) => h / 2 + (z - focusZ) * scale
  const world = (u: number, v: number) => ({
    x: focusX + (u - w / 2) / scale,
    z: focusZ + (v - h / 2) / scale,
  })
  const hits: { u: number; v: number; place: Place }[] = []
  const labels: { x: number; y: number; r: number; b: number; place: Place }[] = []

  function select(place: Place, centre = false) {
    selected = place
    const region = biome(place.z)
    rows.forEach((r, i) => r.setAttribute('aria-pressed', String(region === i)))
    caption.textContent = place.name + '  ·  ' + distance(player, place) + ' m away'
    sail.disabled = !canTravel || region > unlocked
    sail.textContent =
      region > unlocked
        ? 'Passage locked'
        : !canTravel
          ? 'Travel unavailable'
          : 'Travel to ' + names[region]
    sail.onclick = () => {
      if (canTravel && region <= unlocked) travel(region)
    }
    if (centre) {
      focusX = place.x
      focusZ = place.z
      scale = Math.min(w / 70, h / 62)
    }
    draw()
  }
  function fit() {
    focusX = (target.x + player.x) / 2
    focusZ = (target.z + player.z) / 2
    scale = Math.min(w / (Math.abs(target.x - player.x) + 75), h / (Math.abs(target.z - player.z) + 53))
    draw()
  }
  function zoom(factor: number, u = w / 2, v = h / 2) {
    const anchor = world(u, v)
    scale = limit(scale * factor, Math.min(h / 640, w / 192), 25)
    focusX = anchor.x - (u - w / 2) / scale
    focusZ = anchor.z - (v - h / 2) / scale
    draw()
  }
  function draw() {
    if (!w || !h) return
    const c = context
    focusX = limit(focusX, -96, 96)
    focusZ = limit(focusZ, -576, 64)
    hits.length = 0
    labels.length = 0
    c.textAlign = 'center'
    c.fillStyle = '#243c3c'
    c.fillRect(0, 0, w, h)
    c.imageSmoothingEnabled = scale < 5
    c.drawImage(image, X(-96), Z(-576), 192 * scale, 640 * scale)
    c.strokeStyle = '#15292020'
    c.lineWidth = 1
    c.beginPath()
    const grid = scale < 2 ? 64 : scale < 8 ? 16 : 8
    for (let x = -96; x < 96; x += grid) {
      c.moveTo(X(x), 0)
      c.lineTo(X(x), h)
    }
    for (let z = -576; z < 64; z += grid) {
      c.moveTo(0, Z(z))
      c.lineTo(w, Z(z))
    }
    c.stroke()
    c.lineJoin = 'round'
    c.beginPath()
    for (let z = 63; z >= -576; z--) {
      const x = z <= -16 && z >= -40 ? 0 : trail(z)
      c.lineTo(X(x), Z(z))
    }
    c.moveTo(X(-8), Z(-5))
    c.lineTo(X(7), Z(-4))
    c.lineTo(X(30), Z(-4))
    c.lineWidth = limit(scale * 0.73, 2, 10) + 2
    c.strokeStyle = '#63482a88'
    c.stroke()
    c.lineWidth -= 2
    c.strokeStyle = '#f6d79f'
    c.stroke()

    // Use the floodway and the central corridor to reach distant objectives.
    c.beginPath()
    c.moveTo(X(player.x), Z(player.z))
    const crossing = player.x > 7 && Math.abs(player.z + 4) < 3
    const release = target.x >= 29 && Math.abs(target.z + 4) < 2
    if (crossing && !release) c.lineTo(X(7), Z(-4))
    if (Math.abs(target.z - player.z) > 20) {
      c.lineTo(X(0), Z(player.z))
      c.lineTo(X(0), Z(target.z))
    }
    if (release && !crossing) c.lineTo(X(7), Z(-4))
    c.lineTo(X(target.x), Z(target.z))
    c.setLineDash([5, 4])
    c.lineWidth = 3
    c.strokeStyle = '#933920'
    c.stroke()
    c.setLineDash([])
    const marker = (point: Place, accent: string, off: number) => {
      const u = X(point.x),
        v = Z(point.z)
      if (u < 0 || u > w || v < 0 || v > h) return
      hits.push({ u, v, place: point })
      c.fillStyle = accent
      c.strokeStyle = '#1b3432'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(u, v - 9)
      c.lineTo(u + 7, v)
      c.lineTo(u, v + 9)
      c.lineTo(u - 7, v)
      c.closePath()
      c.fill()
      c.stroke()
      c.font = 'bold 13px Georgia,serif'
      const width = Math.ceil(c.measureText(point.name).width) + 14
      const x = limit(u - width / 2, 3, w - width - 3),
        y = limit(v + off, 3, h - 25)
      if (labels.some((box) => x < box.r && box.x < x + width && y < box.b && box.y < y + 22)) return
      labels.push({ x, y, r: x + width, b: y + 22, place: point })
      c.fillStyle = '#142c2ded'
      c.fillRect(x, y, width, 22)
      c.fillStyle = accent
      c.textAlign = 'center'
      c.fillText(point.name, x + width / 2, y + 15)
    }
    marker(selected, '#ffdf80', -34)
    if (distance(selected, target) > 2) marker(target, '#ffb995', 13)
    for (const place of places) {
      if (distance(place, selected) * scale < 18 || distance(place, target) * scale < 18) continue
      if (!ports.includes(place) && scale < 2.5) continue
      marker(place, '#fff3cf', 13)
    }
    c.save()
    c.translate(X(player.x), Z(player.z))
    c.rotate(-player.yaw)
    c.fillStyle = '#a2ffee'
    c.strokeStyle = '#0b282a'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(0, -14)
    c.lineTo(9, 10)
    c.lineTo(0, 6)
    c.lineTo(-9, 10)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
    c.fillStyle = '#122f31de'
    c.fillRect(12, 12, 36, 55)
    c.fillStyle = '#ffe4ac'
    c.font = 'bold 13px Georgia'
    c.fillText('N', 30, 29)
    c.beginPath()
    c.moveTo(30, 33)
    c.lineTo(40, 57)
    c.lineTo(30, 52)
    c.lineTo(20, 57)
    c.fill()
    const units = [1, 2, 5, 10, 20, 50, 100].find((n) => n * scale >= 35) ?? 100
    c.fillStyle = '#142c2ddd'
    c.fillRect(12, h - 49, units * scale + 20, 36)
    c.fillStyle = '#fff1cc'
    c.fillRect(22, h - 24, units * scale, 2)
    c.fillText(units + ' m', 22 + (units * scale) / 2, h - 30)
  }
  function pick(u: number, v: number) {
    const hit =
      hits.find((hit) => Math.hypot(hit.u - u, hit.v - v) <= 14) ??
      labels.find((box) => u >= box.x && u <= box.r && v >= box.y && v <= box.b)
    if (hit) {
      select(hit.place)
      return
    }
    const pt = world(u, v)
    if (inside(pt.x, pt.z)) select({ ...pt, name: names[biome(pt.z)] })
  }
  mark.onclick = () => pin(selected.x, selected.z)
  locate.onclick = () => select({ ...player, name: 'You' }, true)
  route.onclick = fit
  mission.onclick = () => select(target, true)
  minus.onclick = () => zoom(0.72)
  plus.onclick = () => zoom(1 / 0.72)
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(e.deltaY > 0 ? 0.83 : 1 / 0.83, e.offsetX, e.offsetY)
  }
  let drag: { u: number; v: number; x: number; z: number; id: number } | undefined
  canvas.onpointerdown = (e) => {
    if (drag) return
    canvas.setPointerCapture(e.pointerId)
    drag = { u: e.offsetX, v: e.offsetY, x: focusX, z: focusZ, id: e.pointerId }
  }
  canvas.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    focusX = drag.x - (e.offsetX - drag.u) / scale
    focusZ = drag.z - (e.offsetY - drag.v) / scale
    draw()
  }
  canvas.onpointerup = (e) => {
    if (drag && e.pointerId === drag.id && Math.hypot(e.offsetX - drag.u, e.offsetY - drag.v) < 5)
      pick(e.offsetX, e.offsetY)
  }
  canvas.onlostpointercapture = () => {
    drag = undefined
  }
  canvas.onkeydown = (e) => {
    switch (e.key) {
      case '+':
      case '=':
        zoom(1.4)
        break
      case '-':
        zoom(1 / 1.4)
        break
      case 'ArrowUp':
        focusZ -= 35 / scale
        break
      case 'ArrowDown':
        focusZ += 35 / scale
        break
      case 'ArrowLeft':
        focusX -= 35 / scale
        break
      case 'ArrowRight':
        focusX += 35 / scale
        break
      case 'Enter':
        pick(w / 2, h / 2)
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
    draw()
  }
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    const first = !w
    w = canvas.clientWidth
    h = canvas.clientHeight
    const dpi = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(w * dpi)
    canvas.height = Math.round(h * dpi)
    context.setTransform(dpi, 0, 0, dpi, 0, 0)
    if (first) fit()
    else draw()
  }
  select(target)
  resize()
  new ResizeObserver(resize).observe(canvas)
}
