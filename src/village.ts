import * as T from 'three'
import { kit } from './landmarks'

const oak = 0x623428,
  pine = 0xa5663d,
  walnut = 0x38232a,
  gilt = 0xf9be5d,
  flax = 0xffe7ae
const red = 0xc23f26,
  blue = 0x1e545d,
  copper = 0xb75832,
  turquoise = 0x46b89f
const steel = 0x454456,
  amber = 0xffaa32,
  honey = 0xffdc75,
  ink = 0x281c2c

// Stipple keeps the large plank faces readable while using one tile for the whole village.
function timber() {
  let seed = 469
  const data = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const row = i >> 7
    const grain = 235 + (seed >>> 27) - ((row * 37) % 25)
    data[i] = data[i + 1] = data[i + 2] = Math.min(255, grain)
    data[i + 3] = 255
  }
  const map = new T.DataTexture(data, 32, 32)
  map.magFilter = T.NearestFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return new T.MeshLambertMaterial({ map })
}

type Boxes = ReturnType<typeof kit>
function lantern(body: Boxes, light: Boxes, x: number, y: number, z: number) {
  body.box(x, y + 0.42, z, 0.052, 0.58, 0.052, walnut)
  light.box(x, y, z, 0.31, 0.46, 0.31, honey)
  for (const sign of [-1, 1]) {
    body.box(x, y + sign * 0.25, z, 0.44, 0.088, 0.44, walnut)
    body.box(x, y + sign * 0.32, z, 0.27, 0.066, 0.27, gilt)
    for (const end of [-1, 1]) body.box(x + sign * 0.155, y, z + end * 0.155, 0.036, 0.44, 0.036, oak)
  }
}

function person(
  parent: T.Object3D,
  name: 'Oru' | 'Linn' | 'Pilot' | 'Sava',
  x: number,
  y: number,
  z: number,
  yaw: number,
) {
  const figure = new T.Group()
  figure.name = name
  figure.position.set(x, y, z)
  figure.rotation.y = yaw
  parent.add(figure)
  const pilot = name === 'Oru',
    child = name === 'Linn' || name === 'Pilot'
  const skin = pilot ? 0xb86a41 : child ? 0xe79c64 : 0x9e5634
  const hair = pilot ? 0xdfd1ba : child ? 0x3d2535 : 0x642c22
  const coat = pilot ? blue : child ? 0x3c7889 : 0x874339
  const scarf = pilot ? turquoise : child ? 0xe7492b : amber
  if (name === 'Linn') figure.scale.setScalar(0.81)
  const b = kit(),
    h = kit()
  for (const s of [-1, 1]) {
    const leg = name === 'Linn' ? kit() : b
    const hip = name === 'Linn' ? 0.63 : 0
    leg.box(s * 0.142, 0.34 - hip, 0, 0.246, 0.62, 0.265, steel)
    leg.box(s * 0.144, 0.126 - hip, 0.052, 0.26, 0.225, 0.37, walnut)
    leg.box(s * 0.144, 0.22 - hip, 0.038, 0.28, 0.082, 0.315, pine)
    if (hip) {
      const foot = leg.finish(figure)
      foot.position.y = hip
      foot.name = s < 0 ? 'leftLeg' : 'rightLeg'
    }
    b.box(s * 0.34, 1.08, 0, 0.19, 0.35, 0.289, coat, s * 0.18)
    b.box(s * 0.37, 0.909, 0.023, 0.205, 0.095, 0.3, scarf)
    b.box(s * 0.36, 0.78, 0.055, 0.174, 0.19, 0.236, skin)
  }
  b.box(0, 0.92, 0, 0.55, 0.74, 0.365, coat)
  b.box(0, 0.96, 0.192, 0.36, 0.645, 0.047, pilot ? pine : child ? 0x448da0 : flax)
  b.box(0, 0.773, 0.016, 0.594, 0.088, 0.41, walnut)
  b.box(0.07, 0.775, 0.242, 0.12, 0.103, 0.043, gilt)
  b.box(-0.228, 0.713, 0.21, 0.15, 0.216, 0.1, oak)
  b.box(-0.228, 0.771, 0.252, 0.16, 0.066, 0.05, pine)
  b.box(-0.126, 1.065, 0.245, 0.1, 0.1, 0.045, gilt, Math.PI / 4)
  b.box(0, 1.303, 0.023, 0.59, 0.146, 0.475, scarf)
  b.box(0.175, 1.144, 0.259, 0.132, 0.34, 0.076, scarf, 0.13)
  b.box(0.193, 1.011, 0.264, 0.13, 0.048, 0.081, flax, 0.13)
  if (child) {
    // Wax seal on the courier envelope.
    b.box(-0.255, 0.94, 0.289, 0.388, 0.237, 0.027, flax, 0.12)
    b.box(-0.255, 0.94, 0.31, 0.07, 0.07, 0.032, red, 0.785)
    b.box(-0.38, 0.866, 0.3, 0.12, 0.116, 0.09, skin)
  }
  b.finish(figure)
  h.box(0, 0.316, 0, 0.544, 0.53, 0.503, skin)
  h.box(0, 0.548, -0.024, 0.603, 0.178, 0.551, hair)
  h.box(0, 0.348, -0.2, 0.591, 0.439, 0.209, hair)
  for (const s of [-1, 1]) {
    h.box(0.275 * s, 0.412, -0.012, 0.084, 0.24, 0.455, hair)
    h.box(0.282 * s, 0.251, 0.065, 0.075, 0.131, 0.145, skin)
    h.box(0.13 * s, 0.301, 0.255, 0.116, 0.083, 0.018, flax)
    h.box(0.112 * s, 0.297, 0.269, 0.068, 0.093, 0.017, ink)
    h.box(0.112 * s - 0.015, 0.319, 0.282, 0.025, 0.025, 0.01, 0xffffff)
    h.box(0.137 * s, 0.388, 0.261, 0.138, 0.044, 0.032, hair, -s * 0.093)
  }
  h.box(0, 0.228, 0.26, 0.077, 0.086, 0.05, skin)
  h.box(0, 0.141, 0.261, 0.12, 0.026, 0.024, 0x813a32)
  if (pilot) {
    h.box(0, 0.049, 0.128, 0.468, 0.177, 0.296, hair)
    h.box(0, -0.025, 0.17, 0.304, 0.109, 0.264, 0xada69e)
    for (const s of [-1, 1]) {
      h.box(0.116 * s, 0.158, 0.29, 0.208, 0.067, 0.069, hair, -s * 0.14)
      h.box(0.232 * s, 0.173, 0.227, 0.068, 0.151, 0.114, hair)
    }
    for (let i = 0; i < 5; i++)
      h.box(
        0,
        0.551 + i * 0.064,
        0,
        0.99 - i * 0.165,
        0.079,
        0.951 - i * 0.16,
        i === 1 ? oak : i % 2 ? pine : gilt,
      )
    h.box(-0.24, 0.701, 0.335, 0.106, 0.19, 0.061, red, 0.4)
  } else if (child) {
    h.box(0, 0.509, 0.23, 0.483, 0.098, 0.129, hair)
    h.box(0.17, 0.447, 0.25, 0.134, 0.165, 0.087, hair)
    for (const s of [-1, 1]) {
      h.box(0.309 * s, 0.09, -0.081, 0.134, 0.42, 0.167, hair, s * 0.11)
      h.box(0.33 * s, -0.084, -0.082, 0.14, 0.065, 0.176, scarf)
      h.box(0.33 * s, -0.176, -0.082, 0.111, 0.128, 0.114, hair)
    }
    h.box(0, 0.605, -0.009, 0.622, 0.049, 0.57, scarf)
    h.box(-0.256, 0.504, 0.248, 0.103, 0.103, 0.11, gilt, Math.PI / 4)
  } else {
    h.box(0, 0.56, 0, 0.64, 0.114, 0.649, flax)
    h.box(0, 0.673, -0.02, 0.57, 0.14, 0.59, red)
    h.box(0.062, 0.734, -0.074, 0.44, 0.1, 0.46, copper)
    h.box(0.17, 0.676, 0.29, 0.104, 0.104, 0.036, gilt, 0.785)
    for (const s of [-1, 1]) h.box(0.105 * s, 0.184, 0.285, 0.192, 0.062, 0.048, hair, s * 0.19)
  }
  if (name === 'Pilot') {
    h.box(-0.18, 0.53, 0.29, 0.085, 0.204, 0.055, 0xddd3c4)
    h.box(0, 0.16, -0.36, 0.276, 0.51, 0.17, hair)
  }
  const head = h.finish(figure)
  head.position.y = 1.312
  return head
}

function stall(parent: T.Object3D, grain: T.Material, bulbs: T.Material) {
  // Local +Z is the counter front. Turn east towards the approach from the bells.
  const frame = new T.Group()
  frame.name = 'Oru’s ferry exchange'
  frame.position.set(-9.45, 7, -5.3)
  frame.rotation.y = Math.PI / 2
  parent.add(frame)
  const b = kit(),
    glow = kit()
  const box = b.box
  for (let j = 0; j < 11; j++)
    box(j * 0.478 - 2.39, 0.055, 0.084, 0.466, 0.146, 4.46, j % 2 ? pine : 0x915132)
  for (let j = 0; j < 8; j++) box(0, 0.289 + j * 0.327, -1.94, 5.3, 0.321, 0.14, j % 2 ? 0x754634 : oak)
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(s * 2.46, 1.69, end * 1.927, 0.204, 3.34, 0.215, walnut)
      box(s * 2.46, 0.229, end * 1.927, 0.33, 0.42, 0.33, steel)
      box(s * 2.46, 2.77, end * 1.927, 0.258, 0.112, 0.272, gilt)
      box(s * 2.162, 2.76, end * 1.927, 0.126, 0.983, 0.132, oak, -s * 0.788)
    }
    box(s * 2.46, 2.99, 0, 0.215, 0.213, 5.36, oak)
    lantern(b, glow, s * 1.972, 2.228, 2.34)
  }
  // Awning with hem, stripes, timber ridge and a cut-brass ferry emblem.
  for (let i = -6; i <= 6; i++) {
    const stripe = i % 2 === 0 ? red : 0xffd08a
    for (let j = -4; j <= 4; j++)
      box(i * 0.44, 3.92 - Math.abs(j) * 0.176, j * 0.57, 0.444, 0.198, 0.606, stripe)
    box(i * 0.44, 3.03, 2.54, 0.44, 0.29, 0.11, stripe)
    box(i * 0.44, 2.88, 2.54, 0.301, 0.129, 0.109, stripe)
    box(i * 0.44, 2.898, 2.607, 0.218, 0.043, 0.022, gilt)
  }
  box(0, 4.106, 0, 6, 0.185, 0.33, walnut)
  box(0, 3.51, 1.71, 1.53, 1.494, 0.164, blue, 0.785)
  box(0, 3.51, 1.807, 1.384, 1.384, 0.063, gilt, 0.785)
  box(0, 3.51, 1.862, 1.233, 1.233, 0.076, blue, 0.785)
  for (let i = -2; i <= 2; i++)
    box(i * 0.181, 3.335 + Math.abs(i) * 0.052, 1.934, 0.18, 0.108, 0.068, flax)
  box(0, 3.71, 1.935, 0.065, 0.523, 0.068, gilt)
  for (let i = 0; i < 3; i++)
    box(-0.078 - i * 0.046, 3.815 - i * 0.103, 1.935, 0.116 + i * 0.083, 0.101, 0.068, flax)
  for (let i = 0; i < 17; i++)
    box((i - 8) * 0.277, 0.574, 1.977, 0.268, 0.985, 0.546, i % 2 ? 0x955432 : pine)
  for (const y of [0.24, 0.89]) box(0, y, 2.266, 4.82, 0.103, 0.12, walnut)
  box(0, 1.049, 1.953, 4.94, 0.136, 0.793, oak)
  box(0, 1.118, 1.953, 4.91, 0.03, 0.78, pine)
  box(0, 0.567, 2.335, 1.19, 0.734, 0.026, blue)
  box(0, 0.567, 2.359, 0.412, 0.412, 0.048, gilt, 0.785)
  box(0, 0.567, 2.398, 0.254, 0.254, 0.049, turquoise, 0.785)
  // Leather ledger, loose coins, tied scrolls, oil flasks and piled apples.
  box(0.05, 1.162, 2.04, 0.645, 0.074, 0.452, walnut, 0, 0.115)
  box(0.05, 1.194, 2.04, 0.594, 0.071, 0.429, flax, 0, 0.115)
  box(0.05, 1.21, 2.044, 0.072, 0.093, 0.47, red, 0, 0.115)
  for (let i = 0; i < 6; i++) {
    box(-0.48, 1.152 + i * 0.032, 2.12, 0.149, 0.03, 0.149, gilt, 0, i * 0.23)
    box(0.686 + (i % 3) * 0.13, 1.187 + Math.floor(i / 3) * 0.139, 1.992, 0.118, 0.118, 0.422, flax)
    box(0.686 + (i % 3) * 0.13, 1.187 + Math.floor(i / 3) * 0.139, 1.992, 0.13, 0.13, 0.088, red)
  }
  for (let j = 0; j < 3; j++) {
    const y = 0.55 + j * 0.678
    box(0, y, -1.587, 4.569, 0.076, 0.585, pine)
    for (let i = 0; i < 9; i++) {
      const x = i * 0.45 - 1.83,
        h = 0.23 + ((i * 7 + j) % 4) * 0.042
      box(x, y + 0.046 + h / 2, -1.54, 0.256, h, 0.26, [turquoise, blue, copper, flax][(i + 2 * j) % 4])
      box(x, y + 0.111 + h, -1.54, 0.14, 0.147, 0.139, gilt)
    }
  }
  for (const s of [-1, 1]) {
    box(s * 1.587, 1.229, 1.982, 0.793, 0.211, 0.55, walnut)
    for (let i = 0; i < 8; i++)
      box(
        s * 1.587 + ((i % 4) - 1.5) * 0.178,
        1.384 + Math.sin(i) * 0.035,
        1.839 + Math.floor(i / 4) * 0.208,
        0.177,
        0.176,
        0.17,
        s > 0 ? amber : red,
        i * 0.24,
      )
  }
  b.finish(frame).material = grain
  glow.finish(frame).material = bulbs
  const lamp = new T.PointLight(0xffc16b, 4.7, 6.1, 2)
  lamp.position.set(-0.8, 2.34, 2.4)
  frame.add(lamp)
  return person(frame, 'Oru', 0, 0.13, 1.368, 0)
}

function skiff(scene: T.Scene, grain: T.Material, bulbs: T.Material) {
  const boat = new T.Group()
  boat.name = 'Reed ferry'
  scene.add(boat)
  const b = kit(),
    light = kit()
  for (let j = -5; j <= 5; j++) {
    const t = Math.max(0, Math.abs(j) - 2)
    const width = 2.22 - t * 0.5
    const y = t * t * 0.049
    b.box(0, y, j * 0.416, width, 0.442, 0.43, j % 2 ? oak : pine)
    for (const s of [-1, 1]) {
      b.box((s * width) / 2, 0.226 + y, 0.416 * j, 0.162, 0.34, 0.439, blue)
      b.box((s * width) / 2, 0.423 + y, 0.416 * j, 0.182, 0.084, 0.446, gilt)
    }
  }
  for (const s of [-1, 1]) {
    b.box(0, 0.672, s * 2.11, 0.878, 0.477, 0.143, blue)
    for (const end of [-1, 1]) b.box(0.814 * s, 1.107, end * 0.872 - 0.51, 0.116, 1.827, 0.121, oak)
  }
  for (let i = -4; i <= 4; i++)
    b.box(0.239 * i, 2.506 - i * i * 0.029, -0.51, 0.255, 0.138, 2.356, i % 2 ? 0xaf4a28 : red)
  b.box(0.83, 1.31, -0.51, 0.034, 0.932, 1.649, flax)
  b.box(0.869, 1.31, -0.51, 0.039, 0.533, 0.533, blue, 0.78)
  b.box(0, 1.397, -1.35, 1.562, 0.955, 0.053, blue)
  b.box(0.625, 1.09, 0.762, 0.1, 1.684, 0.106, walnut)
  lantern(b, light, 0.625, 1.344, 0.792)
  b.finish(boat).material = grain
  light.finish(boat).material = bulbs
  const head = person(boat, 'Linn', -0.34, 0.22, 0.868, -Math.PI / 2)
  return { boat, head }
}

export function futureBoat(scene: T.Scene) {
  const { boat } = skiff(scene, timber(), new T.MeshBasicMaterial({ color: 0xffefbd }))
  const pilot = person(boat, 'Pilot', 0.31, 0.22, 0.36, -0.55)
  return { boat, pilot }
}

export function village(scene: T.Scene, terrain: (x: number, z: number) => number) {
  const grain = timber()
  const bulbs = new T.MeshBasicMaterial({ color: new T.Color(2.45, 1.85, 1.28) })
  const oru = stall(scene, grain, bulbs)
  const sava = person(scene, 'Sava', -2, terrain(-2, -135), -135, 0.67)
  const { boat, head } = skiff(scene, grain, bulbs)
  const houses = [
    [-24, -33],
    [-33, -42],
    [-18, -43],
  ]
  const b = kit(),
    window = kit()
  for (const [i, [x, z]] of houses.entries()) {
    const y = terrain(x, z) + 0.36
    const tile = [0x376063, 0x833f32, 0x38514e][i]
    b.box(x, y - 2.54, z, 6.8, 5.1, 5.5, 0x615047)
    b.box(x, y + 1.91, z, 6.56, 3.82, 5.18, 0xe1b579)
    for (let j = 0; j < 6; j++) {
      const w = 8.57 - j * 1.29
      b.box(x, y + 3.91 + j * 0.59, z, w, 0.644, 6.69, tile)
      b.box(x, y + 3.656 + j * 0.59, z, w + 0.14, 0.121, 6.84, walnut)
      if (j < 5) b.box(x, y + 4 + j * 0.59, z + 3.396, w - 1.596, 0.61, 0.12, j % 2 ? pine : oak)
    }
    b.box(x, y + 7.367, z, 0.49, 0.39, 7.09, oak)
    b.box(x + 1.84, y + 6.021, z - 0.75, 0.836, 3.56, 0.836, 0x855247)
    b.box(x + 1.84, y + 7.91, z - 0.75, 1.085, 0.24, 1.085, steel)
    b.box(x, y + 1.321, z + 2.604, 1.165, 2.652, 0.173, oak)
    for (const s of [-1, 1]) {
      b.box(x + s * 3.206, y + 1.92, z, 0.289, 3.982, 5.561, walnut)
      const a = x + s * 1.931
      b.box(a, y + 2.067, z + 2.671, 1.793, 1.911, 0.21, walnut)
      window.box(a, y + 2.067, z + 2.8, 1.53, 1.581, 0.06, honey)
      for (let j = -1; j <= 1; j++) b.box(a + 0.38 * j, y + 2.067, z + 2.876, 0.065, 1.633, 0.061, oak)
      b.box(a, y + 2.076, z + 2.88, 1.61, 0.091, 0.067, oak)
      b.box(a, y + 1.122, z + 2.845, 1.926, 0.136, 0.53, pine)
      lantern(b, window, x + s * 3.26, y + 2.956, z + 3.129)
    }
    window.box(x, y + 4.81, z + 3.48, 0.83, 0.83, 0.061, amber, 0.785)
    b.box(x, y + 4.81, z + 3.53, 0.093, 1.195, 0.067, oak)
    b.box(x, y + 4.81, z + 3.53, 1.195, 0.093, 0.067, oak)
  }
  b.finish(scene).material = grain
  window.finish(scene).material = bulbs
  return {
    blocked(x: number, z: number) {
      return (
        (x > -11.69 && x < -7.06 && Math.abs(z + 5.3) < 2.683) ||
        Math.hypot(x + 2, z + 135) < 0.4 ||
        houses.some(([a, c]) => Math.abs(x - a) < 3.42 && Math.abs(z - c) < 2.82)
      )
    },
    update(time: number, progress = 0, ending = '') {
      const tow = T.MathUtils.smoothstep(progress, 0, 1)
      boat.position.set(
        26 - 14 * tow + 0.16 * Math.sin(0.54 * time),
        4.422 + 0.043 * Math.sin(2.37 * time),
        -12.2 + 5.1 * tow ** 5 + 0.085 * Math.cos(time),
      )
      boat.rotation.set(
        0.017 * Math.sin(time * 1.83),
        -0.21 - 1.18 * tow + 0.065 * Math.cos(time * 0.41),
        0.038 * Math.cos(time * 1.4),
      )
      head.parent!.visible = !ending
      head.parent!.rotation.y = -Math.PI / 2 + 1.86 * tow
      head.rotation.y = 0.223 * Math.sin(time * 0.79)
      oru.rotation.y = 0.221 * Math.cos(time * 0.737)
      oru.rotation.x = 0.049 * Math.sin(time * 0.937)
      sava.rotation.y = 0.243 * Math.sin(time * 0.59)
    },
  }
}
