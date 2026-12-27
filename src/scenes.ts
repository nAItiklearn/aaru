import * as T from 'three'
import { kit } from './landmarks'
import { futureBoat } from './village'
import { terrain } from './world'

const tau = 2 * Math.PI,
  gold = 0xf4b857,
  brass = 0xa85929,
  slate = 0x273344,
  jade = 0x1c7173,
  red = 0xd63d2d,
  ivory = 0xffe3a2
const lit = new T.MeshBasicMaterial({ color: new T.Color(1.65, 1.45, 1.26) })
function light(batch: ReturnType<typeof kit>, parent: T.Object3D) {
  const mesh = batch.finish(parent)
  mesh.material = lit
  mesh.castShadow = false
  return mesh
}

function floodway(scene: T.Scene) {
  const deck = new T.Group()
  deck.name = 'Bellwater • floodway'
  scene.add(deck)
  const b = kit(),
    arrows = kit(),
    launch = kit()
  for (const [x, z] of [
    [10.5, -4],
    [14, -4],
    [17.5, -4],
    [23, -4],
    [26.5, -4],
    [30, -4],
    [18, -7],
  ]) {
    b.box(x, 6.5, z, 3.48, 0.56, 3.58, slate)
    for (let i = -3; i <= 3; i++)
      b.box(x + i * 0.5, 6.89, z, 0.493, 0.22, 3.6, i % 2 ? 0x996140 : 0xb7784b)
    for (const s of [-1, 1]) {
      b.box(x, 6.62, z + 1.77 * s, 3.45, 0.23, 0.12, brass)
      for (const d of [-1, 1]) {
        b.box(x + 1.39 * d, 6, z + 1.48 * s, 0.37, 1.96, 0.36, jade)
        b.box(x + 1.39 * d, 6.96, z + 1.48 * s, 0.39, 0.08, 0.39, gold)
      }
      if (z === -4)
        for (let j = 0; j < (x === 17.5 ? 3 : 1); j++)
          arrows.box(
            x + 0.53 * j - 0.2,
            7.014,
            z + 0.32 * s,
            0.19,
            0.026,
            0.84,
            x === 17.5 ? gold : ivory,
            0,
            -s * 0.64,
          )
    }
  }
  // Across the gap the paint breaks off at the edge of the last plank.
  for (const x of [19.13, 21.37]) arrows.box(x, 7.011, -4, 0.15, 0.02, 3.56, 0xff8520)
  b.box(18, 7.33, -8, 1.26, 0.66, 0.78, 0x7a3622)
  for (const s of [-1, 1]) b.box(18 + s * 0.46, 7.34, -8, 0.11, 0.68, 0.82, gold)
  b.box(18, 7.58, -7.59, 0.22, 0.27, 0.12, gold)
  const top = kit()
  top.box(0, 0.14, 0.39, 1.33, 0.28, 0.85, brass)
  top.box(0, 0.32, 0.39, 1.24, 0.1, 0.58, red)
  for (const s of [-1, 1]) top.box(s * 0.46, 0.18, 0.4, 0.123, 0.38, 0.88, gold)
  const lid = top.finish(deck)
  lid.position.set(18, 7.66, -8.39)
  // Keep the center of each landing unobstructed.
  for (const x of [7, 31]) {
    const color = x === 7 ? gold : red
    const frame = x === 7 ? launch : b
    const post = x === 7 ? 6.75 : 31.18
    frame.box(post, 7.6, -5.38, 0.45, 1.2, 0.44, slate)
    for (const h of [7.1, 8.11]) frame.box(post, h, -5.38, 0.55, 0.18, 0.56, brass)
    frame.box(post, 8.49, -5.38, 0.64, 0.64, 0.67, color, 0.785)
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16
      frame.box(
        x + Math.cos(a) * 0.77,
        7.035,
        -4 + Math.sin(a) * 0.77,
        0.132,
        0.064,
        0.31,
        color,
        0,
        -a,
      )
    }
  }
  launch.finish(scene)
  b.finish(deck)
  const marks = light(arrows, deck)
  const beacon = kit()
  for (const s of [-1, 1]) beacon.box(s * 0.15, 0, 0, 0.15, 0.52, 0.54, 0xff411e, s * -0.77)
  const latch = light(beacon, deck)
  latch.position.set(31.18, 9.42, -5.38)
  let lastActive = -10
  return (time: number, active: boolean, open: boolean) => {
    if (active) lastActive = time
    deck.position.y = 0.018 - 2.48 * T.MathUtils.smoothstep(time - lastActive, 0, 0.8)
    marks.visible = active
    latch.position.y = 9.42 + 0.16 * Math.sin(time * 4)
    lid.rotation.x = T.MathUtils.lerp(lid.rotation.x, open ? -1.82 : 0, 0.2)
  }
}

function wheels(scene: T.Scene) {
  const faces = kit()
  const dials = [-3, 0, 3].map((x, i) => {
    const needle = kit()
    faces.box(x, 8.35, -267, 0.52, 2.9, 0.6, slate)
    faces.box(x, 9.97, -267, 1.86, 1.86, 0.56, jade, 0.785)
    for (let j = 0; j < 24; j++) {
      const a = (j * tau) / 24
      faces.box(
        x + Math.sin(a) * 1.28,
        10 + Math.cos(a) * 1.28,
        -266.9,
        0.36,
        0.16,
        0.45,
        j % 2 ? brass : gold,
        -a,
      )
      if (j % 8 === 0)
        faces.box(
          x + Math.sin(a) * 1.08,
          10 + Math.cos(a) * 1.08,
          -266.53,
          0.3,
          0.3,
          0.25,
          [0xff8738, ivory, 0x9664eb][j / 8],
          0.785,
        )
    }
    for (let j = 0; j <= i; j++)
      faces.box(x + (j - i * 0.5) * 0.18, 8.16, -266.64, 0.102, 0.41, 0.15, ivory)
    needle.box(0, 0.43, 0, 0.12, 0.86, 0.16, 0x91ffff)
    needle.box(0, 0.81, 0, 0.21, 0.21, 0.18, ivory, 0.785)
    needle.box(0, 0, 0, 0.29, 0.29, 0.21, gold, 0.785)
    const pointer = light(needle, scene)
    pointer.position.set(x, 10, -266.38)
    return pointer
  })
  faces.finish(scene)
  const ray = kit()
  for (const x of [-3, 0, 3])
    ray.box(x * 0.5, 15, -267, 0.083, Math.hypot(10, x), 0.085, 0x8fffff, Math.atan2(x, 10))
  ray.box(0, 36, -268, 0.32, 32, 0.32, 0x90fbff)
  const beam = light(ray, scene)
  const hand = kit(),
    rim = kit()
  for (let i = 0; i < 64; i++) {
    const a = (tau * i) / 64
    hand.box(
      Math.sin(a) * 11.5,
      Math.cos(a) * 11.5,
      0,
      1.09,
      i % 4 === 0 ? 1.67 : 0.54,
      0.93,
      i % 4 === 0 ? gold : brass,
      -a,
    )
  }
  hand.box(0, 5.5, 0.53, 0.53, 11, 0.65, ivory)
  hand.box(0, 11, 0.75, 2.42, 2.42, 0.93, 0x65f6ff, 0.785)
  hand.box(0, 0, 0, 4, 4, 3.25, gold, 0.785)
  rim.box(0, 37, -523, 1.76, 1.76, 0.73, gold, 0.785)
  const rotor = light(hand, scene)
  rotor.position.set(0, 24, -524)
  rim.finish(scene)
  return (stage: number, angle: number, mirrors: number[], dt: number) => {
    for (let i = 0; i < 3; i++) {
      const pointer = dials[i]
      const delta = (-(mirrors[i] ?? 0) * tau) / 3 - pointer.rotation.z
      pointer.rotation.z += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-13 * dt))
    }
    beam.visible = stage >= 7
    rotor.rotation.z = stage === 8 ? -angle * tau : 0
  }
}

function ribs(scene: T.Scene) {
  const flakes = kit(),
    frost = kit()
  for (const z of [-391, -401, -411, -421]) {
    const y = terrain(0, z)
    for (let i = -10; i <= 10; i++) {
      flakes.box(i * 0.62, y + 0.09, z, 0.55, 0.12, 1.9, 0xff593e)
      for (let j = 0; j < 6; j++)
        flakes.box(i * 0.62, y + 2.2 + j * 2 + 0.7 * Math.sin(i * 21), z, 0.087, 0.52, 0.13, 0xff8943)
      frost.box(i * 0.62, y + 5 + Math.cos(i * 4), z, 0.27, 5, 0.48, 0x80eaff, 0.08 * Math.sin(i))
    }
  }
  const sparks = light(flakes, scene),
    shards = light(frost, scene)
  const { boat, pilot } = futureBoat(scene)
  const level = terrain(2, -426)
  boat.position.set(2, level, -426)
  return (time: number, stage: number, ice: number) => {
    sparks.visible = stage === 7 && ice <= 0
    sparks.position.y = 0.52 + 0.46 * Math.sin(time * 6)
    shards.visible = stage === 7 && ice > 0
    shards.position.y = 1.6 + 0.23 * Math.sin(time * 4)
    pilot.rotation.y = 0.31 * Math.sin(time)
    boat.visible = stage < 11
    boat.position.y = level + (stage >= 8 ? 0.28 + 0.05 * Math.cos(time * 2) : -0.51)
  }
}

function home(scene: T.Scene) {
  const h = kit(),
    p = kit(),
    trees = kit()
  h.box(0, 2, 0, 6, 4, 5, 0xeab375)
  for (let i = 0; i < 7; i++) h.box(0, 4 + i * 0.34, 0, 7 - i * 0.91, 0.39, 6, i % 2 ? red : 0xb42f28)
  for (const s of [-1, 1]) {
    h.box(s * 2, 2, 2.5, 1.15, 1.36, 0.11, ivory)
    h.box(s * 2, 2, 2.6, 0.12, 1.4, 0.13, brass)
    h.box(s * 2, 2, 2.6, 1.34, 0.11, 0.13, brass)
    for (const d of [-1, 1]) h.box(s * 3, 0, d * 2.5, 0.38, 8, 0.38, slate)
  }
  h.box(0, 1.21, 2.59, 1.41, 2.42, 0.22, jade)
  h.box(0.42, 1.21, 2.74, 0.15, 0.15, 0.13, gold)
  // Lowbank's porch and tide marks emerge last.
  for (const s of [-1, 1]) {
    h.box(3 * s, 2, 2.53, 0.28, 4.3, 0.31, slate)
    h.box(2 * s, 1.24, 2.62, 1.66, 0.15, 0.46, brass)
    h.box(2 * s, 2.01, 2.64, 0.09, 1.44, 0.11, brass)
    h.box(2 * s, 3.04, 2.63, 1.68, 0.18, 0.52, jade)
    for (const side of [-1, 1]) h.box(2 * s + side * 0.78, 2.12, 2.55, 0.34, 1.46, 0.15, jade)
    h.box(s, 1.74, 3.37, 0.16, 3.55, 0.17, slate)
    h.box(s, 3.49, 3.1, 0.19, 0.18, 1.48, brass)
  }
  for (let k = 0; k < 7; k++)
    h.box(0, 0.06, 2.65 + 0.24 * k, 6.6, 0.18, 0.23, k % 2 ? 0x965038 : 0xaf623c)
  h.box(0, 3.66, 3, 2.66, 0.22, 1.65, jade)
  h.box(0, 3.05, 3.46, 0.36, 0.49, 0.36, ivory)
  h.box(1.75, 5.67, -0.94, 0.74, 2.23, 0.86, slate)
  h.box(1.75, 6.77, -0.94, 1, 0.24, 1.05, brass)
  const house = h.finish(scene)
  p.box(-7.41, 8.31, -5.31, 0.53, 0.35, 0.68, ivory)
  p.box(-7.41, 8.31, -5.31, 0.55, 0.38, 0.07, red)
  p.box(-7.41, 8.31, -5.31, 0.08, 0.38, 0.71, red)
  const parcel = p.finish(scene)
  for (let i = 0; i < 4; i++) {
    const x = -14 + i * 3,
      z = -12
    const y = terrain(x, z)
    trees.box(x, y + 1.6, z, 0.39, 3.2, 0.39, brass)
    for (const s of [-1, 1]) {
      trees.box(x + s * 0.73, y + 2.56, z, 0.23, 2.21, 0.21, brass, -s * 0.79)
      trees.box(x + s * 1.4, y + 3.68, z, 0.18, 0.91, 0.17, brass)
    }
  }
  const orchard = trees.finish(scene)
  const { boat, pilot } = futureBoat(scene)
  const linn = boat.getObjectByName('Linn')!
  const left = linn.getObjectByName('leftLeg')!,
    right = linn.getObjectByName('rightLeg')!
  boat.remove(linn)
  scene.add(linn)
  let start = -1
  return (time: number, ending: string, sold: boolean) => {
    if (!ending) start = -1
    else if (start < 0) start = time
    const elapsed = time - start
    const rise = T.MathUtils.smoothstep(elapsed, 0, 4)
    house.visible = boat.visible = ending === 'house'
    house.position.set(-7, 6 - 11 * (1 - rise), -25)
    boat.position.set(-3.8, 4.45 + 0.06 * Math.sin(time * 2), -21)
    pilot.rotation.y = 0.46 * Math.sin(time)
    orchard.visible = ending === 'warning'
    parcel.visible = linn.visible = !!ending
    const stride = ending === 'warning' ? Math.sin(rise * Math.PI * 18) * 0.64 : 0
    left.rotation.x = stride
    right.rotation.x = -stride
    if (ending === 'house') {
      linn.position.set(-4.14, 4.67, -20.13)
      linn.rotation.y = 2
    } else {
      linn.position.set(7 - 12 * rise, 7 - 0.18 * stride ** 2, -3)
      linn.rotation.y = -Math.PI / 2 + (sold ? 0 : 1.96 * T.MathUtils.smoothstep(elapsed, 3.7, 4.35))
    }
  }
}

export function scenes(scene: T.Scene) {
  const pads = floodway(scene),
    turn = wheels(scene),
    freeze = ribs(scene),
    returnHome = home(scene)
  let last = 0
  return (
    time: number,
    stage: number,
    progress: number,
    mirrors: number[],
    ice: number,
    ending: string,
    angle: number,
    remaining: number,
    chestOpen = false,
    sold = false,
  ) => {
    pads(time, remaining > 0 || stage >= 2 || progress > 0, chestOpen)
    turn(stage, angle, mirrors, Math.max(0, time - last))
    freeze(time, stage, ice)
    returnHome(time, ending, sold)
    last = time
  }
}
