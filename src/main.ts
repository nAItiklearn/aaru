import { carve } from './title'
import { village } from './village'
import { finish } from './finish'
import * as T from 'three'
import { fork } from './fork'
import { landmarks } from './landmarks'
import { chunks } from './chunks'
import { flora } from './flora'
import { sky } from './sky'
import { water } from './water'
import { biome, clear, terrain, falls, walkHeight, names } from './world'
import { Walker } from './walker'
import { Echo } from './echo'
import { bells } from './bells'
import { sounds } from './sound'

const $ = (id: string) => document.getElementById(id)!
function label(id: string, text: string) {
  if ($(id).textContent !== text) $(id).textContent = text
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(72, 1, 0.055, 360)
const renderer = new T.WebGLRenderer({ antialias: true })
const canvas = renderer.domElement
document.body.append(canvas)
carve($('logo') as HTMLCanvasElement)
const renderWorld = finish(renderer)
function settings(show: boolean) {
  $('settings').hidden = !show
  $('ui').classList.toggle('settings', show)
}
$('settingsButton').onclick = () => settings(true)
$('back').onclick = () => settings(false)
const sound = sounds()
const drawFork = fork(renderer),
  atmosphere = sky(scene, renderer),
  trees = flora(scene, terrain, biome, clear)
const lakes = water(scene, renderer, camera, terrain, falls),
  sites = landmarks(scene),
  settlement = village(scene, terrain),
  chimes = bells(scene)
const echo = new Echo()
const saveKey = 'aaru.bellwater.1'
let redraw = true,
  frozen = false
let ready = false,
  paused = true,
  explore = false,
  started = false,
  checkpoint = false,
  crossed = false,
  muted = false
let time = 0,
  rise = -1,
  struck = -10,
  cue = 0,
  cueTime = -10,
  quality = 1,
  notice = '',
  until = 0,
  region = 0
const p = new Walker((x, z) =>
  trees.blocked(x, z) || sites.blocked(x, z) || settlement.blocked(x, z)
    ? Infinity
    : walkHeight(x, z, explore || rise >= 2.3),
)
function resize() {
  redraw = true
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  const budget = Math.sqrt((1600 * 900) / (innerWidth * innerHeight))
  renderer.setPixelRatio(
    [Math.min(0.76, budget * 0.8), Math.min(1, budget), Math.min(2, devicePixelRatio * 1.25)][quality],
  )
  renderer.setSize(innerWidth, innerHeight)
  label('graphics', 'Graphics · ' + ['Low', 'Medium', 'Ultra'][quality])
}
window.onresize = resize
function notify(message: string, duration = 2) {
  notice = message
  until = time + duration
}
function save() {
  if (explore) return
  try {
    localStorage.setItem(saveKey, JSON.stringify({ stage: echo.stage, checkpoint, crossed }))
  } catch {
    label('status', 'Storage unavailable. Progress lasts for this session.')
  }
}
try {
  const s = JSON.parse(localStorage.getItem(saveKey) || 'null')
  if (s && Number.isInteger(s.stage) && s.stage >= 0 && s.stage <= 3) {
    echo.stage = s.stage
    checkpoint = !!s.checkpoint
    crossed = echo.complete && !!s.crossed
    rise = echo.complete ? 10 : -1
  }
  const q = localStorage.getItem('aaru.quality')
  if (q && ['0', '1', '2'].includes(q)) quality = Number(q)
} catch {
  label('status', 'Could not load saved progress.')
}
function changeQuality() {
  quality = (quality + 1) % 3
  resize()
  try {
    localStorage.setItem('aaru.quality', String(quality))
  } catch {}
  notify($('graphics').textContent!)
}
resize()
function reset() {
  p.reset(0, explore ? 28 - region * 128 : crossed ? -45 : checkpoint ? -4 : 28)
  p.pitch = explore || !checkpoint ? -0.32 : crossed ? 0 : 0.15
  echo.phase = echo.complete ? 'restored' : 'idle'
  cue = 0
  until = 0
}
reset()
function menu() {
  redraw = true
  paused = true
  p.keys.clear()
  p.buffer = 0
  if (document.pointerLockElement) document.exitPointerLock()
  sound.pause()
  $('ui').classList.add('menu')
  label('chapter', started ? '◆  ' + names[biome(p.z)] : '◆  Five waters')
  label('play', started ? 'Resume' : checkpoint ? 'Continue adventure' : 'Begin adventure')
  label('switch', explore ? 'Return to adventure  →' : 'Explore all five regions  →')
  $('restart').hidden = !checkpoint || explore
  $('restart').style.display = checkpoint && !explore ? 'block' : 'none'
  label('restart', 'Restart adventure')
  if (started)
    label(
      'story',
      explore
        ? 'Follow the trail north through the five valleys. Your adventure save is separate.'
        : crossed
          ? 'Bellwater is flowing again. The trail north is open for exploration.'
          : checkpoint
            ? 'Use your tuning fork to answer each phrase. The last echo flows backwards.'
            : 'Wake the bells below the green roof to restore the crossing.',
    )
}
function capture() {
  try {
    canvas
      .requestPointerLock()
      ?.catch(() => notify('Use the arrow keys to look, or click to capture the mouse.'))
  } catch {}
}
function play() {
  if (!ready) return
  started = true
  paused = false
  settings(false)
  $('ui').classList.remove('menu', 'title')
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  sound.awake()
  capture()
}
$('play').onclick = play
$('pause').onclick = menu
$('switch').onclick = () => {
  explore = !explore
  region = 0
  reset()
  play()
}
$('graphics').onclick = changeQuality
$('sound').onclick = () => {
  muted = !muted
  sound.mute(muted)
  label('sound', muted ? 'Sound off' : 'Sound on')
}
$('restart').onclick = () => {
  if ($('restart').textContent !== 'Confirm restart') {
    label('restart', 'Confirm restart')
    return
  }
  echo.stage = 0
  checkpoint = crossed = false
  rise = -1
  save()
  reset()
  play()
}
const nearby = () => !explore && !echo.complete && Math.abs(p.x) < 8 && p.z < 1 && p.z >= -16
function listen() {
  if (!nearby()) return
  p.reset(0, -4)
  p.pitch = 0.16
  p.keys.clear()
  checkpoint = true
  save()
  echo.start(time, 0.75)
  cue = 0
  until = 0
}
function ring(n: number) {
  chimes.ring(n, time)
  sound.bell(n)
  cue = n
  cueTime = time
}
function hit(n: number) {
  struck = time
  if (!nearby() || echo.phase !== 'answer') return
  const result = echo.hit(n, time)
  if (result === 'miss') {
    sound.bell(0)
    cue = 0
    return
  }
  ring(n)
  if (result === 'save' || result === 'restore') {
    save()
    if (result === 'restore') {
      rise = 0
      notify('The current returns', 2.3)
    } else notify('Echo restored', 1)
  }
}
canvas.onclick = () => {
  if (paused) return
  if (!document.pointerLockElement) {
    capture()
    return
  }
  if (nearby() && echo.phase === 'idle') {
    listen()
    return
  }
  const aim = p.x - Math.tan(p.yaw) * (p.z + 12)
  if (Math.cos(p.yaw) > 0 && Math.abs(aim) < 4.5) hit(Math.round(aim / 2.9) + 2)
  else struck = time
}
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && !paused) menu()
}
window.onmousemove = (e) => {
  if (document.pointerLockElement && !paused) {
    p.yaw -= e.movementX * 0.002
    p.pitch -= e.movementY * 0.002
  }
}
window.onkeydown = (e) => {
  if (!ready || e.repeat) return
  if (paused) {
    if (e.code === 'Escape') settings(false)
    if (e.code === 'KeyP') play()
    return
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    menu()
    return
  }
  if (e.code === 'KeyQ') changeQuality()
  if (e.code === 'KeyR') {
    reset()
    notify('Back at checkpoint')
  }
  if (e.code === 'KeyE') listen()
  if (/^Digit[123]$/.test(e.code)) hit(Number(e.key))
  p.keys.add(e.code)
  if (e.code === 'Space') {
    e.preventDefault()
    p.buffer = 0.13
  }
}
window.onkeyup = (e) => p.keys.delete(e.code)
window.onblur = () => {
  if (!paused) menu()
}

function story(dt: number) {
  if (!explore && rise >= 0) {
    const old = rise
    rise += dt
    if (old < 2.3 && rise >= 2.3) sound.bell(4)
    if (!crossed && p.z < -42 && Math.abs(p.x) < 3) {
      crossed = true
      save()
      notify('Bellwater restored   ◆   The northern trail is open', 6)
    }
  }
  if (explore) region = biome(p.z)
  if (nearby()) {
    if (!checkpoint) {
      checkpoint = true
      save()
      notify('Checkpoint reached', 1.1)
    }
    const note = echo.update(time)
    if (note) ring(note)
  } else if (!echo.complete) echo.phase = 'idle'
  let goal = 'Follow the trail to the green roof',
    hint = ''
  if (explore || crossed) {
    const b = biome(p.z)
    goal = b === 4 ? 'Reach the sun ring' : 'North to ' + names[b + 1]
    if (b === 4 && p.z < -519) goal = 'Sunreturn  ·  End of the trail'
  } else if (echo.complete)
    goal = rise < 2.3 ? 'Watch the causeway rise' : 'Cross the bridge and pass under the stone arch'
  else if (nearby()) {
    goal = 'Echo ' + (echo.stage + 1) + ' of 3' + (echo.reverse ? '   ·   Answer in reverse' : '')
    const state = echo.phase
    if (state === 'idle') hint = 'E   ·   Listen to the bells'
    if (state === 'retry') hint = 'That echo slipped away. Listen again.'
    if (state === 'listen') hint = time - cueTime < 0.5 && cue ? 'Listen   ◆   ' + cue : 'Listen…'
    if (state === 'answer')
      hint =
        (echo.reverse ? 'Reverse' : 'Repeat') +
        ' with 1  2  3    ·    ' +
        echo.index +
        ' / ' +
        echo.phrase.length +
        '    ·    E replay'
  } else if (p.z < 2) goal = 'Return to the green roof   ·   R checkpoint'
  label('place', names[biome(p.z)])
  label('mode', explore ? '◆  Explore' : crossed ? '◆  Bellwater restored' : '◆  Aaru   /   01')
  label('goal', goal)
  label('hint', time < until ? notice : hint)
  const fall = falls[biome(p.z) * 2]
  sound.update(p.distance, p.y < 4.4, Math.hypot(p.x - fall.x, p.z - fall.z))
}
let panorama = 0
let last = performance.now(),
  acc = 0,
  frames = 0
const stats = {
  calls: 0,
  triangles: 0,
  frames: 0,
  geometries: 0,
  textures: 0,
  dpr: 1,
  shadowMapSize: 2048,
  shadowCastingLights: 1,
}
function frame(now: number) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
  last = now
  if (started && paused && !redraw) {
    requestAnimationFrame(frame)
    return
  }
  redraw = false
  if (!paused && !frozen) {
    time += dt
    acc += dt
    while (acc >= 1 / 120) {
      p.step(1 / 120)
      acc -= 1 / 120
    }
    story(dt)
  }
  const title = !started
  if (title) {
    panorama += dt
    camera.position.set(
      11 + Math.sin(panorama * 0.13) * 1.1,
      12.8 + Math.cos(panorama * 0.16) * 0.4,
      8.5,
    )
    camera.rotation.set(-0.145, 0.08 + Math.sin(panorama * 0.09) * 0.048, 0, 'YXZ')
  } else {
    const a = acc * 120
    camera.position.set(
      T.MathUtils.lerp(p.previousX, p.x, a),
      Math.max(4.58, T.MathUtils.lerp(p.previousEye, p.eye, a)),
      T.MathUtils.lerp(p.previousZ, p.z, a),
    )
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
  }
  const fov = title ? 72 : 72 + p.run * 5
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  // Fog obscures distant tiles. Keep them out of both scene and mirror draw lists.
  for (const child of scene.children) {
    if (child.userData.chunk)
      child.visible = Math.abs(child.userData.centerZ - p.z) < (quality === 0 ? 176 : 260)
  }
  const day = atmosphere(title ? 160 : time, camera, quality)
  const elapsed = title ? panorama : time
  settlement.update(elapsed)
  sites.update(elapsed, explore ? 4 : rise)
  chimes.update(time, explore ? 5 : rise)
  trees.update(elapsed, camera.position.z, quality, camera.position.x)
  lakes(elapsed, quality, day)
  const info = renderWorld(scene, camera, quality, title) ?? renderer.info.render
  stats.calls = info.calls
  stats.triangles = info.triangles
  stats.frames = ++frames
  stats.geometries = renderer.info.memory.geometries
  stats.textures = renderer.info.memory.textures
  stats.dpr = renderer.getPixelRatio()
  if (!paused) drawFork(camera.aspect, time, p.distance, Math.max(0, 1 - (time - struck) * 3) ** 2, day)
  requestAnimationFrame(frame)
}
chunks(scene)
  .then(() => {
    if (import.meta.env.DEV)
      Object.assign(window, {
        walker: p,
        renderer,
        echo,
        stats,
        __THREE_GAME_DIAGNOSTICS__: { renderer: stats },
        __THREE_GAME_TEST_HOOKS__: {
          setState(state: string) {
            if (!['overlook', 'night', 'bells'].includes(state)) throw Error('Unknown state')
            paused = false
            started = true
            $('ui').classList.remove('menu', 'title')
            time = state === 'night' ? 275 : 0
            if (state === 'bells') {
              p.reset(0, -4)
              listen()
            } else {
              p.reset(0, 28)
              p.pitch = -0.32
            }
            story(0)
            return { state }
          },
          setPausedForScreenshot(value: boolean) {
            frozen = value
          },
        },
      })
    ready = true
    menu()
    for (const id of ['play', 'switch']) ($(id) as HTMLButtonElement).disabled = false
    requestAnimationFrame(frame)
  })
  .catch(() => label('status', 'Could not load the valley. Reload to try again.'))
