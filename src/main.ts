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
import {
  advance,
  brake,
  buy,
  chapters,
  clue,
  inventory,
  journal,
  pad,
  restore,
  stops,
  turn,
  unlock,
} from './campaign'
import { atlas } from './atlas'
import { scenes } from './scenes'
import { guide, type Target } from './guide'
import './adventure.css'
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

const animate = scenes(scene),
  navigate = guide()
const saveKey = 'aaru.sixth.1'
let game = restore(null)
let redraw = true,
  frozen = false,
  ready = false,
  paused = true,
  explore = false,
  started = false,
  muted = false
let time = 0,
  rise = -1,
  struck = -10,
  quality = 1,
  notice = '',
  until = 0,
  region = 0
let intro = 0,
  ship = 0,
  run = 0,
  limit = 0,
  failures = 0,
  code = '',
  rings = [2, 1, 2],
  wheel = 0,
  braking = 0,
  brakeHit = false,
  ice = 0,
  charge = 1,
  gates = 0,
  gold = false,
  turnSpeed = 0,
  previousYaw = 0
let panel = '',
  pin: Target | null = null,
  talking = false
const mainGate = () => [-56, -184, -312, -440, -573][unlock(game.stage)]
const p = new Walker((x, z) => {
  if (!explore && z < mainGate()) return Infinity
  if (trees.blocked(x, z) || sites.blocked(x, z) || settlement.blocked(x, z)) return Infinity
  if ((run || game.stage >= 2 || explore) && pad(x, z)) return 7
  return walkHeight(x, z, explore || rise >= 2.3)
})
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
    localStorage.setItem(saveKey, JSON.stringify(game))
  } catch {
    label('status', 'Storage unavailable. This session only.')
  }
}
try {
  game = restore(localStorage.getItem(saveKey))
  const q = localStorage.getItem('aaru.quality')
  if (q && ['0', '1', '2'].includes(q)) quality = Number(q)
} catch {
  label('status', 'Could not load progress')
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

const near = (x: number, z: number, r = 4) => Math.hypot(p.x - x, p.z - z) < r
function target(): Target | null {
  if (pin && !ice && !run) return pin
  if (explore) return region < 4 ? { x: 0, z: -128 * (region + 1), name: names[region + 1] } : null
  if (run) return { x: 30, z: -4, name: 'Red release' }
  if (ice) return { x: 0, z: -391 - gates * 10, name: 'Ice arch ' + (gates + 1) }
  if (game.stage === 11 && game.read) return null
  const [x, z, name] = stops[game.stage]
  return { x, z, name }
}
function reset() {
  run = ice = braking = gates = 0
  charge = 1
  code = ''
  rings = game.stage >= 7 ? [0, 0, 0] : [2, 1, 2]
  until = intro = 0
  pin = null
  turnSpeed = 0
  acc = 0
  $('ui').classList.remove('intro')
  const s = game.stage
  rise = s >= 4 ? 5 : -1
  ship = s >= 2 ? 1 : 0
  const points = [
    [0, -4],
    [7, -4],
    [7, -5],
    [0, -4],
    [0, -5],
    [0, -45],
    [0, -133],
    [0, -261],
    [0, -424],
    [0, -515],
    [0, -515],
    [0, 28],
  ]
  const [x, z] = explore ? [0, 28 - 128 * region] : points[s]
  p.reset(x, z)
  p.keys.clear()
  p.pitch = explore || s === 11 ? -0.32 : s === 3 ? 0.16 : s === 9 || s === 10 ? 0.4 : 0
  if (!explore && s <= 2) p.yaw = s === 0 ? Math.PI / 2 : s === 2 ? 0 : -Math.PI / 2
  previousYaw = p.yaw
}
function progress() {
  const reward = advance(game, game.stage)
  pin = null
  code = ''
  save()
  if (reward) notify('+' + reward + ' marks', 1.8)
  return reward
}
function stop() {
  p.keys.clear()
  p.buffer = 0
  p.vx = p.vz = 0
  redraw = true
  paused = true
  if (document.pointerLockElement) document.exitPointerLock()
  sound.pause()
}
function menu() {
  stop()
  settings(false)
  $('ui').classList.add('menu')
  label('chapter', names[biome(p.z)])
  label('play', started ? 'Resume' : game.stage ? 'Continue the crossing' : 'Rescue the passenger')
  label('switch', explore ? 'Return to adventure' : 'Explore all five regions')
  $('restart').hidden = !game.stage || explore
  label('restart', 'Restart adventure')
  label(
    'story',
    !started && !game.stage
      ? '“That boat was empty when I sent it.”'
      : explore
        ? 'Follow the river through the five valleys.'
        : stops[game.stage][3],
  )
}
function capture() {
  try {
    canvas.requestPointerLock()?.catch(() => {})
  } catch {}
}
function play() {
  if (!ready) return
  const fresh = !started && !explore && !game.stage
  started = true
  paused = false
  panel = ''
  talking = false
  $('overlay').hidden = true
  settings(false)
  $('ui').classList.remove('menu', 'title', 'reading')
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  sound.awake()
  capture()
  if (fresh) {
    shot(5.6)
    sound.bell(0)
  }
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
  game = restore(null)
  failures = 0
  gold = false
  save()
  reset()
  started = false
  play()
}
function open(which: string, content: string, required = false) {
  stop()
  panel = which
  talking = required
  $('ui').classList.add('reading')
  $('overlay').hidden = false
  $('closePanel').hidden = required
  $('panel').className = which === 'map' ? 'map' : 'panel'
  $('panel').innerHTML = content
  $('panel').scrollTop = 0
}
$('closePanel').onclick = play
function action(title: string, fn: () => void, primary = false) {
  const btn = document.createElement('button')
  btn.innerHTML = title
  btn.onclick = fn
  if (primary) btn.className = 'primary'
  $('panel').append(btn)
  return btn
}
function dialogue(
  who: string,
  title: string,
  text: string,
  options: [string, () => void][] = [['Continue', play]],
) {
  open('dialogue', '<small>' + who + '</small><h2>' + title + '</h2><p>' + text + '</p>', true)
  options.forEach(([name, fn], i) => action(name, fn, i === 0))
  $('panel').querySelector('button')?.focus()
}
function map() {
  open('map', '<div id="atlas"></div>')
  atlas(
    $('atlas'),
    p,
    target() ?? { x: p.x, z: p.z, name: 'You' },
    explore ? 4 : unlock(game.stage),
    explore || (game.owned.includes(4) && !run && !ice && !braking),
    (i) => {
      if (!explore && (!game.owned.includes(4) || i > unlock(game.stage) || run || ice || braking))
        return
      reset()
      p.reset(0, 28 - 128 * i)
      play()
      notify(names[i])
    },
    (x, z) => {
      pin = { x, z, name: 'Waypoint' }
      play()
      notify('Waypoint set  ·  X clears it')
    },
    game.ending,
  )
}
function shop() {
  if (explore || !game.stage) {
    notify(explore ? 'Trading is available in the story' : 'Meet Oru to open the shop')
    return
  }
  open('shop', '<small>Bellwater · ' + game.marks + ' marks</small><h2>Oru’s outfitter</h2>')
  inventory.forEach(([title, cost, effect], i) => {
    const owned = game.owned.includes(i)
    const button = action(
      '<b>' + (owned ? 'Equipped' : cost + ' marks') + '</b>' + title + '<span>' + effect + '</span>',
      () => {
        if (buy(game, i)) {
          save()
          shop()
        }
      },
    )
    button.disabled = owned || game.marks < cost
  })
  action('Return to the river', play, true)
}
function book() {
  open(
    'book',
    '<small>Field journal  ·  ' +
      game.marks +
      ' marks</small><h2>' +
      chapters[unlock(game.stage)] +
      '</h2><p>' +
      (explore
        ? 'Free exploration. Your campaign is saved separately.'
        : game.read
          ? 'For the seventh crossing.'
          : stops[game.stage][3]) +
      '</p>',
  )
  action('River map   ·   M', map, true)
  if (!explore && game.stage) action('Outfitter   ·   B', shop)
  if (pin)
    action('Clear waypoint', () => {
      pin = null
      book()
    })
  if (!explore && game.stage >= 2)
    action('Replay floodway   ·   Best ' + game.best.toFixed(2) + ' s', () => {
      reset()
      p.reset(7, -4)
      p.yaw = -Math.PI / 2
      play()
      launch()
    })
  if (!explore)
    $('panel').insertAdjacentHTML(
      'beforeend',
      '<p>' +
        game.owned.map((i) => inventory[i][0]).join(' · ') +
        '</p>' +
        journal(game)
          .reverse()
          .map((t) => '<div class="line">' + t + '</div>')
          .join(''),
    )
}

function shot(seconds: number) {
  until = 0
  intro = seconds
  $('ui').classList.add('intro')
  p.keys.clear()
}
function launch() {
  run = 0.001
  limit = 8 + Math.min(failures, 4) * 2 + (game.owned.includes(1) ? 4 : 0)
  p.reset(7, -4)
  p.pitch = -0.26
  p.yaw = -Math.PI / 2
  pin = null
  p.keys.clear()
  until = 0
  sound.bell(2)
}
function lost(reason: string) {
  if (run) {
    failures++
    p.reset(7, -4)
    p.yaw = -Math.PI / 2
    if (game.stage !== 1) {
      reset()
      notify(reason + '  ·  Replay from J')
      return
    }
  } else p.reset(0, -384)
  run = ice = gates = 0
  charge = 1
  p.keys.clear()
  sound.bell(0)
  notify(reason + '  ·  E to retry', 2.3)
}
function letter(sold: boolean) {
  game.sold = sold
  progress()
  dialogue(
    'Linn · Tomorrow’s postmark',
    sold ? 'You let him read it.' : 'You kept your promise.',
    clue(game) +
      (sold ? ' Oru pays you 12 marks.' : '') +
      '<br><br>That’s how Mum used to call the bridge. The numbers are on the bells.',
  )
}
function end(ending: string) {
  game.ending = ending
  progress()
  reset()
  const home = ending === 'house'
  dialogue(
    'Aaru   ◆   Epilogue',
    home ? 'A light at Lowbank' : 'The summer we gave back',
    home
      ? 'A roof breaks the surface. The five towns must share the river now. Linn and the pilot watch sunrise together.' +
          (game.sold
            ? ' Oru hangs his confession beside his licence.'
            : ' Oru hands Linn the unopened letter.')
      : 'The council reads your warning. The orchard dries up, but forty families get to stay. Linn walks past without recognising you.' +
          (game.sold ? '' : ' Then she turns and knocks twice.'),
    [
      [
        'Return to Bellwater',
        () => {
          play()
          shot(5)
        },
      ],
    ],
  )
}
function use() {
  if (explore) return
  const s = game.stage,
    [x, z] = stops[s]
  if (run) {
    if (near(18, -8, 2.1) && !game.chest) {
      game.chest = true
      game.marks += 9
      save()
      sound.bell(4)
      notify('Coffer opened  ·  +9 marks')
      return
    }
    if (near(30, -4, 2.3) && p.grounded && p.y >= 7) {
      const result = run
      game.best = game.best ? Math.min(game.best, run) : run
      run = 0
      save()
      if (s !== 1) {
        reset()
        notify('Crossing complete  ·  ' + result.toFixed(2) + ' s')
        return
      }
      progress()
      ship = 0
      p.reset(29, -4)
      p.yaw = Math.PI / 2
      shot(3.1)
      sound.bell(4)
    }
    return
  }
  if (!near(x, z, 4.3)) {
    notify('Follow the gold marker  ·  M for the map')
    return
  }
  pin = null
  if (s === 0) {
    progress()
    dialogue(
      'Oru   /   Ferryman',
      'A hand on the glass',
      'That skiff arrived without a pilot. See the little hand wiping the glass? Pull the red release across the inlet before the stones sink.<br><br>Take these 8 marks. Run east from the gold pad. Jump the gap after the third stone.',
      [
        [
          'I’ll get them out',
          () => {
            p.yaw = -Math.PI / 2
            play()
          },
        ],
        [
          'Spend 8 marks at the stall',
          () => {
            p.yaw = -Math.PI / 2
            shop()
          },
        ],
      ],
    )
  } else if (s === 1) launch()
  else if (s === 2) {
    if (ship < 1) {
      notify('The ferry is still docking')
      return
    }
    dialogue(
      'Linn   /   Passenger',
      'You’re younger this time.',
      'Mum said I’d know you by your fork. This letter is in your handwriting. It’s dated tomorrow.<br><br>Please don’t let him read it. Oru offered twelve marks for the seal.',
      [
        ['Keep Linn’s secret', () => letter(false)],
        ['Sell the seal   ·   +12 marks', () => letter(true)],
      ],
    )
  } else if (s === 3) {
    p.reset(0, -5)
    p.pitch = 0.17
    notify(clue(game), 6)
  } else if (s === 5 || s === 8) {
    if (!braking) {
      brakeHit = brake(wheel, s === 8)
      braking = 1
      struck = time
      sound.bell(1)
    }
  } else if (s === 6) {
    rings = [2, 1, 2]
    notify('Mirrors reset  ·  Each turn moves its neighbour too.')
  } else if (s === 7 && !ice) {
    p.reset(0, -384)
    p.pitch = 0.02
    p.keys.clear()
    pin = null
    ice = 1
    charge = 1
    gates = 0
    until = 0
  } else if (s === 9) notify('The bridge answered III, I, II. Now reverse it.', 4)
  else if (s === 10)
    dialogue(
      'Mira   /   The last pilot',
      'One passage left',
      'Send a warning and Lowbank will never flood. Linn will forget you. Or bring the last house home now and leave the high valleys to share what little water remains.',
      [
        ['Send the warning', () => end('warning')],
        ['Bring home the house', () => end('house')],
      ],
    )
  else if (s === 11) {
    game.read = true
    save()
    dialogue(
      'A parcel in a child’s handwriting',
      'For the seventh crossing.',
      'Inside is a map of a river that runs through the sky.<br><br>Aaru • The Sixth Crossing<br>End of the journey. Your charts and equipment are yours to keep.',
      [['Keep exploring', play]],
    )
  }
}
function hit(n: number) {
  struck = time
  if (explore || run) return
  const s = game.stage,
    [x, z] = stops[s]
  if (!near(x, z, 4.3)) return
  if (s === 6) {
    sound.bell(n)
    if (turn(rings, n - 1)) {
      progress()
      dialogue(
        'Mira   /   +24 marks',
        'The second sky',
        'The beams meet. In the glass, a woman steers Linn’s boat through a wall of ice.<br><br>“I sent the letter. Who sent the boat?” Two knocks come from your fork. Follow the signal north.',
      )
    }
    return
  }
  if (s !== 3 && s !== 9) return
  const answer = s === 3 ? '312' : '213'
  code += n
  if (s === 3) chimes.ring(n, time)
  if (!answer.startsWith(code)) {
    code = ''
    sound.bell(0)
    notify('The signal broke  ·  E for a clue')
    return
  }
  sound.bell(n)
  until = 0
  if (code === answer) {
    progress()
    if (s === 3) {
      p.reset(0, -5)
      p.pitch = 0.02
      rise = 0
      notify('The river remembers', 2)
    } else use()
  }
}
function interactLabel() {
  switch (game.stage) {
    case 0:
      return 'E  ·  Speak to Oru'
    case 1:
      return 'E  ·  Light the crossing   /   Space jumps the gap'
    case 2:
      return 'E  ·  Speak to Linn'
    case 3:
      return '1  2  3   ·   Ring the bells     E   ·   Read the clue'
    case 4:
      return 'Walk under the stone arch'
    case 5:
    case 8:
      return 'E   ·   Brake in gold. The wheel coasts a quarter turn.'
    case 6:
      return '1  2  3 turn pairs   ·   All must face dawn   ·   E reset'
    case 7:
      return 'E   ·   Start the ice run   /   Hold F only under each arch'
    case 9:
      return '1  2  3   ·   Reverse the bridge code    E   ·   Clue'
    case 10:
      return 'E   ·   Choose the last passage'
    default:
      return 'E   ·   Open the parcel'
  }
}
function updateTrial(dt: number) {
  const s = game.stage
  if (run) {
    run += dt
    if (run >= limit || p.y < 6.5 || p.x > 32 || Math.abs(p.z + 4) > 6)
      lost(run >= limit ? 'Lantern out' : 'Missed the stones')
    return
  }
  if (s === 4) {
    const before = rise
    rise += dt
    if (before < 2.3 && rise >= 2.3) sound.bell(4)
    if (p.z < -42 && Math.abs(p.x) < 3) {
      progress()
      dialogue(
        'Linn   /   +18 marks',
        'Count the reflections.',
        'Five towers. Six reflections. Someone under the water is asking for passage.<br><br>The mill on the far ridge starts turning backwards. Find Sava there.',
      )
    }
  }
  if (s === 5 || s === 8) {
    if (braking) {
      const step = Math.min(dt / 0.68, braking)
      wheel = (wheel + 0.25 * (braking ** 2 - (braking - step) ** 2)) % 1
      braking -= step
      if (braking === 0) {
        if (!brakeHit) {
          notify('Missed the index. Press E when the pointer reaches gold.')
          sound.bell(0)
        } else {
          progress()
          wheel = 0
          if (s === 5)
            dialogue(
              'Sava   /   +20 marks',
              'One barrel of rain',
              '“My father signed for one barrel. They charged him a street.”<br><br>Lowbank. Forty homes. Thirty-nine evacuated. ' +
                (game.sold
                  ? 'Linn makes you read the missing entry aloud.'
                  : 'Linn whispers, “Lily Row. That’s my street.”') +
                '<br><br>Sava hands you a survey lens. A face moves in the glass. Take it to Glassmere and turn all three mirrors to dawn.',
            )
          else
            dialogue(
              'Tomorrow’s Linn',
              'Answer the river',
              'The ring has stopped. Read the first bridge signal in reverse. Then decide what should go back.',
            )
        }
      }
    } else wheel = (wheel + dt * (s === 5 ? 0.23 : 0.29)) % 1
  } else if (s < 5) wheel = (wheel + dt * 0.09) % 1
  if (s === 7 && ice) {
    const hold = p.keys.has('KeyF')
    charge = Math.max(0, Math.min(1, charge + dt * (hold ? -0.98 : 1.55)))
    const dz = p.z + 391 + gates * 10
    if (Math.abs(p.x) > 5 || charge === 0 || (dz <= 1.1 && !hold)) {
      lost('Ice shattered')
      return
    }
    if (dz < -1.1) {
      gates++
      sound.bell(2)
      if (gates === 4) {
        ice = 0
        progress()
        dialogue(
          'Rime Choir   /   +28 marks',
          '“Hello, little me.”',
          'The hull splits the ice. A grown woman at the tiller wears Linn’s scarf. The same tear. The same stitch.<br><br>Tomorrow’s Linn has spent a lifetime trying to bring the last house home. Follow her to the solar ring.',
        )
      }
    }
  }
}

function story(dt: number) {
  region = biome(p.z)
  p.boots = !explore && game.owned.includes(0)
  if (!explore) {
    if (game.stage >= 2) ship = Math.min(1, ship + dt * 0.34)
    updateTrial(dt)
  }
  const s = game.stage,
    [x, z, , goal] = stops[s]
  if ((run || ice) && pin) pin = null
  if (pin && near(pin.x, pin.z, 2)) {
    pin = null
    notify('Waypoint reached')
  }
  let hint = '',
    meter = ''
  if (!explore) {
    if (s === 2 && p.x > 12) hint = 'Jump the gap back to Linn   ·   R to return to the dock'
    if (run) {
      hint = near(30, -4, 2.3)
        ? 'E   ·   Pull release'
        : near(18, -8, 2.1) && !game.chest
          ? 'E   ·   Open coffer'
          : p.x < 16.7
            ? 'W forward   ·   Jump at the gold arrows'
            : p.x < 19.55
              ? 'Space   ·   Jump now!'
              : 'Reach the red lever   ·   E to release'
      meter = 'Lantern   ·   ' + Math.max(0, limit - run).toFixed(1) + ' s'
    } else if (ice) {
      const dz = p.z + 391 + gates * 10
      hint = dz < 3 ? 'Hold F now   ·   Keep moving' : 'Release F to recharge   ·   Run north'
      meter =
        'Arch ' +
        (gates + 1) +
        ' / 4  ·  ' +
        Math.max(0, Math.round(dz)) +
        ' m   ·   ' +
        Math.round(charge * 100) +
        '%'
    } else if (near(x, z, 4.3)) {
      hint = interactLabel()
      if (s === 5 || s === 8) {
        const width = s === 5 ? 18 : 10.4
        meter =
          (braking ? 'Coasting…' : 'Brake at ¾ turn') +
          '<i><u style="left:' +
          (75 - width / 2) +
          '%;width:' +
          width +
          '%"></u><em style="left:' +
          wheel * 100 +
          '%"></em></i>'
      }
      if (s === 6) meter = rings.map((v, i) => i + 1 + ' · ' + ['Dawn', 'Noon', 'Night'][v]).join('　')
      if (s === 3 || s === 9) meter = code.padEnd(3, '◇').split('').join('　')
    }
    if (intro > 0)
      hint =
        s === 11
          ? intro < 2
            ? 'A parcel waits at Oru’s counter.'
            : game.ending === 'house'
              ? '“That’s our window, Mum.”'
              : 'She passes without a word.'
          : s === 2
            ? 'Release pulled  ·  +14 marks  ·  The ferry is coming home'
            : intro > 2.8
              ? '“That ferry left empty. Someone’s inside.”'
              : '“Find Oru. Hurry, before the line snaps!”'
  }
  $('hud').dataset.stage = String(s)
  if (!s && !intro && !hint) hint = 'WASD to move   ·   Mouse or arrows to look   ·   Approach Oru'
  label('place', names[region])
  label('mode', explore ? 'Free exploration' : '◆  ' + (unlock(s) + 1) + '  /  ' + chapters[unlock(s)])
  label('balance', explore ? 'Explore' : '◆ ' + game.marks)
  label(
    'goal',
    pin
      ? 'Custom waypoint  ·  X to clear'
      : explore
        ? region === 4
          ? 'Sunreturn · End of the trail'
          : 'North to ' + names[region + 1]
        : game.read
          ? 'The seventh crossing  ·  Journey complete'
          : run
            ? 'Pull the release before the light dies'
            : ice
              ? 'Freeze the arches with F'
              : goal,
  )
  label('hint', time < until ? notice : hint)
  if ($('meter').innerHTML !== meter) $('meter').innerHTML = meter
  const f = falls[region * 2]
  sound.update(p.distance, p.y < 4.4, Math.hypot(p.x - f.x, p.z - f.z))
}
function skip() {
  intro = 0
  $('ui').classList.remove('intro')
  p.keys.clear()
}
canvas.onclick = () => {
  if (paused) return
  if (intro) {
    skip()
    return
  }
  if (!document.pointerLockElement) {
    capture()
    return
  }
  const s = game.stage
  if (!explore && [3, 6, 9].includes(s)) {
    const aim = p.x - Math.tan(p.yaw) * (p.z + 12)
    if (s === 3 && Math.abs(aim) < 4.35 && Math.cos(p.yaw) > 0) hit(Math.round(aim / 2.9) + 2)
    else use()
  } else use()
  struck = time
}
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && !paused) menu()
}
window.onmousemove = (e) => {
  if (document.pointerLockElement && !paused && !intro) {
    p.yaw -= e.movementX * 0.002
    p.pitch = Math.max(-1.49, Math.min(1.49, p.pitch - e.movementY * 0.002))
  }
}
window.onkeydown = (e) => {
  if (!ready || e.repeat) return
  const key = e.code
  if (panel) {
    if (
      !talking &&
      ['Escape', 'KeyP', panel === 'book' ? 'KeyJ' : panel === 'shop' ? 'KeyB' : 'KeyM'].includes(key)
    ) {
      e.preventDefault()
      play()
    } else if (talking && key === 'KeyE' && $('panel').querySelectorAll('button').length === 1) {
      $('panel').querySelector('button')?.click()
    }
    return
  }
  if (paused) {
    if (key === 'Escape') settings(false)
    if (key === 'KeyP') play()
    return
  }
  if (key === 'Escape' || key === 'KeyP') {
    menu()
    return
  }
  if (intro) {
    skip()
    if (key === 'Space' || key === 'KeyE') return
  }
  if (key === 'KeyM') {
    map()
    return
  }
  if (key === 'KeyJ') {
    book()
    return
  }
  if (key === 'KeyB') {
    shop()
    return
  }
  if (key === 'KeyX') pin = null
  if (key === 'KeyQ') changeQuality()
  if (key === 'KeyT' && !explore && game.owned.includes(3)) gold = !gold
  if (key === 'KeyR') {
    reset()
    notify('Checkpoint restored')
  }
  if (key === 'KeyE') {
    use()
    return
  }
  if (/^Digit[123]$/.test(key)) hit(Number(key.slice(-1)))
  p.keys.add(key)
  if (key === 'Space') {
    e.preventDefault()
    p.buffer = 0.15
  }
}
window.onkeyup = (e) => p.keys.delete(e.code)
window.onblur = () => {
  if (!paused) menu()
}
$('mapButton').onclick = map
$('bookButton').onclick = book
$('shopButton').onclick = shop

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
reset()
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
    if (intro > 0) {
      const before = intro
      intro = Math.max(0, intro - dt)
      if (
        game.ending === 'warning' &&
        !game.sold &&
        ((before > 1 && intro <= 1) || (before > 0.53 && intro <= 0.53))
      )
        sound.bell(1)
      if (!intro) skip()
    }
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
  } else if (intro > 0) {
    if (game.stage === 11) {
      const a = 1 - intro / 5
      if (game.ending === 'house') {
        camera.position.set(-0.5 - a, 10 + a, -14 - a)
        camera.lookAt(-6, 6 + a, -24)
      } else {
        camera.position.set(3 - a * 4, 8.9, 1.8)
        camera.lookAt(6 - 12 * T.MathUtils.smoothstep(a, 0, 0.8), 8, -3)
      }
    } else if (game.stage === 2) {
      camera.position.set(28 - ship * 7, 7.9 + Math.sin(ship * Math.PI), -5.3)
      camera.lookAt(26 - 14 * T.MathUtils.smoothstep(ship, 0, 1), 5.6, -12.2 + 5.1 * ship ** 5)
    } else {
      const a = T.MathUtils.smoothstep(5.6 - intro, 2, 5.6)
      camera.position.set(16 * (1 - a), 6.45 + 2.17 * a + Math.sin(a * Math.PI) * 2, -6 + 2 * a)
      camera.rotation.set(-0.04 * (1 - a), -0.82 + a * (0.82 + Math.PI / 2), 0, 'YXZ')
    }
  } else {
    const a = acc * 120
    camera.position.set(
      T.MathUtils.lerp(p.previousX, p.x, a),
      Math.max(4.58, T.MathUtils.lerp(p.previousEye, p.eye, a)),
      T.MathUtils.lerp(p.previousZ, p.z, a),
    )
    camera.rotation.set(p.pitch, p.yaw, p.lean, 'YXZ')
  }
  const fov = title
    ? 72
    : intro
      ? 59
      : !explore && p.keys.has('KeyZ') && game.owned.includes(2)
        ? 32
        : 72 + p.run * 4
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  // Fog obscures distant tiles. Keep them out of both scene and mirror draw lists.
  for (const child of scene.children) {
    if (child.userData.chunk)
      child.visible = Math.abs(child.userData.centerZ - p.z) < (quality === 0 ? 176 : 260)
  }
  const day = atmosphere(title ? 160 : gold && !explore ? 160 : time, camera, quality)
  const elapsed = title ? panorama : time
  const stage = title ? 0 : explore ? 4 : game.stage
  settlement.update(elapsed, title || explore ? 0 : ship, explore || title ? '' : game.ending)
  sites.update(elapsed, title ? -1 : explore ? 4 : rise, wheel, stage)
  animate(
    elapsed,
    stage,
    ship,
    rings,
    ice && p.keys.has('KeyF') ? charge : 0,
    explore || title ? '' : game.ending,
    wheel,
    run ? limit - run : 0,
    game.chest,
    game.sold,
  )
  if (!paused) {
    const goal = target()
    navigate(
      p,
      camera,
      goal,
      goal ? Math.max(7, terrain(goal.x, goal.z)) : 7,
      time,
      dt,
      !explore && p.z < (rise < 2.3 ? -15 : mainGate() + 1),
    )
  }
  chimes.update(time, title ? -1 : explore ? 5 : rise)
  trees.update(elapsed, camera.position.z, quality, camera.position.x)
  lakes(elapsed, quality, day)
  const info = renderWorld(scene, camera, quality, title) ?? renderer.info.render
  stats.calls = info.calls
  stats.triangles = info.triangles
  stats.frames = ++frames
  stats.geometries = renderer.info.memory.geometries
  stats.textures = renderer.info.memory.textures
  stats.dpr = renderer.getPixelRatio()
  turnSpeed +=
    (Math.max(-5, Math.min(5, (p.yaw - previousYaw) / Math.max(dt, 0.001))) - turnSpeed) *
    (1 - Math.exp(-dt * 11))
  previousYaw = p.yaw
  if (!paused && !intro)
    drawFork(
      camera.aspect,
      time,
      p.distance,
      Math.max(0, 1 - (time - struck) * 3) ** 2,
      day,
      p.run,
      p.vy,
      turnSpeed,
    )
  requestAnimationFrame(frame)
}
chunks(scene)
  .then(() => {
    if (import.meta.env.DEV)
      Object.assign(window, {
        walker: p,
        renderer,
        game,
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
              p.pitch = 0.16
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
