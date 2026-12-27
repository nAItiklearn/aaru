import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type XYZ = [number, number, number]
type Section = [number, number, number, number, number]
const V = T.Vector3

// Loft a tapered form along the joint centres. Two radii flatten fingertip pads
// and allow the sleeve to flare around the elbow without stretching the wrist.
function loft(rows: Section[], upright = false, sides = 10) {
  const points = rows.map(([x, y, z]) => new V(x, y, z))
  const ref = upright ? new V(1, 0, 0) : new V(0, 1, 0)
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  let length = 0
  for (let j = 0; j < rows.length; j++) {
    const centre = points[j]
    const tangent = points[Math.min(j + 1, rows.length - 1)]
      .clone()
      .sub(points[Math.max(0, j - 1)])
      .normalize()
    const across = new V().crossVectors(tangent, ref).normalize()
    const axis = new V().crossVectors(across, tangent)
    if (j) length += centre.distanceTo(points[j - 1])
    for (let k = 0; k < sides; k++) {
      const angle = ((k + 0.5) * 2 * Math.PI) / sides
      const v = centre
        .clone()
        .addScaledVector(axis, Math.cos(angle) * rows[j][3])
        .addScaledVector(across, Math.sin(angle) * rows[j][4])
      positions.push(v.x, v.y, v.z)
      uv.push(k / sides, length * 4)
      const a = j * sides + k,
        b = j * sides + ((k + 1) % sides)
      if (j) indices.push(a - sides, b - sides, b, a - sides, b, a)
    }
  }
  const end = (rows.length - 1) * sides
  for (let k = 1; k < sides - 1; k++) indices.push(0, k + 1, k, end, end + k, end + k + 1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry.toNonIndexed()
}

// Bake the pieces that move together into one draw per joint and material.
function batch(parent: T.Object3D, material: T.Material) {
  const pieces: T.BufferGeometry[] = []
  function add(geometry: T.BufferGeometry, color: number) {
    const shade = new T.Color(color)
    const rgb = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) shade.toArray(rgb, i)
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
    pieces.push(geometry)
  }
  function box(pos: XYZ, size: XYZ, color: number, roll = 0, yaw = 0, pitch = 0) {
    const g = new RoundedBoxGeometry(...size, 1, Math.min(...size) * 0.19)
    g.rotateX(pitch)
      .rotateZ(roll)
      .rotateY(yaw)
      .translate(...pos)
    add(g, color)
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(pieces), material)
    parent.add(mesh)
    pieces.forEach((g) => g.dispose())
    return mesh
  }
  return { add, box, finish }
}

function grain() {
  const data = new Uint8Array(128 * 128 * 4)
  let seed = 5621
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const l = 196 + (seed >>> 27) + (i % 128 < 4 ? -8 : 7)
    data[i] = data[i + 1] = data[i + 2] = l
    data[i + 3] = 255
  }
  const tile = new T.DataTexture(data, 128, 128)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.generateMipmaps = true
  tile.minFilter = T.LinearMipMapLinearFilter
  tile.magFilter = T.LinearFilter
  tile.needsUpdate = true
  return tile
}

export function fork(renderer: T.WebGLRenderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.01, 10)
  const key = new T.DirectionalLight(0xffdfb9, 2.2),
    rim = new T.DirectionalLight(0x96efff, 1.2)
  key.position.set(-3, 4, 2)
  rim.position.set(2, 3, -3)
  const fill = new T.HemisphereLight(0xcbdfff, 0xffb184, 1)
  const rig = new T.Group(),
    grip = new T.Group(),
    tool = new T.Group()
  scene.add(fill, key, rim, rig)
  rig.add(grip)
  grip.add(tool)

  const tile = grain()
  const brass = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 44,
    specular: 0xffde94,
    map: tile,
  })
  const hide = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 9,
    specular: 0x362426,
    map: tile,
  })
  const flesh = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 14,
    specular: 0x4a271c,
    map: tile,
  })
  const linen = 0x176463,
    ink = 0x182634,
    leather = 0x713e29,
    dark = 0x3b2222,
    gold = 0xe7a04c,
    bronze = 0x9e5424
  const arm = batch(rig, hide),
    trim = batch(rig, brass)
  // Arm in wrist-local space, pointing down and back toward the camera.
  const wrist = new V(0.082, -0.052, 0.095)
  grip.position.copy(wrist)
  const band = (t: number, width: number, r: number, bulge = 0) => {
    const slice = (s: number, extra: number): Section => [
      wrist.x + s * 0.56,
      wrist.y - s * 0.65,
      wrist.z + s * 0.74,
      r * 0.91 + extra,
      r + extra,
    ]
    return loft(
      [
        slice(t, 0),
        slice(t + width * 0.12, bulge),
        slice(t + width * 0.88, bulge),
        slice(t + width, 0),
      ],
      false,
      12,
    )
  }
  arm.add(band(0, 0.44, 0.091, 0.007), dark)
  arm.add(band(0.047, 0.22, 0.095, 0.009), leather)
  arm.add(band(0.175, 0.34, 0.112, 0.014), linen)
  for (const t of [0.061, 0.143, 0.196]) {
    arm.add(band(t - 0.012, 0.033, 0.108, 0.006), dark)
    trim.add(band(t, 0.012, 0.116, 0.003), gold)
  }
  arm.add(band(0.211, 0.062, 0.128, 0.008), 0x33837d)
  arm.add(band(0.27, 0.24, 0.134, 0.013), 0x184958)
  // Cuff badge and linen saddle stitching on the camera-facing edge.
  trim.box([0.098, -0.066, 0.253], [0.084, 0.084, 0.016], gold, 0.76, -0.55, -0.48)
  trim.box([0.094, -0.062, 0.26], [0.063, 0.063, 0.016], ink, 0.76, -0.55, -0.48)
  trim.box([0.089, -0.057, 0.267], [0.027, 0.027, 0.018], 0x58e3c9, 0.76, -0.55, -0.48)
  for (let i = 0; i < 8; i++) {
    arm.box(
      [0.018 + i * 0.009, -0.086 - i * 0.008, 0.188 + i * 0.012],
      [0.008, 0.004, 0.005],
      0xf1bc71,
      -0.3,
    )
  }
  arm.finish()
  trim.finish()

  // Pivot the grasp about the wrist so the handle stays inside the hand.
  const fist = new T.Group()
  fist.position.copy(wrist).negate()
  grip.add(fist)
  tool.position.copy(fist.position)
  const glove = batch(fist, hide)
  glove.add(
    loft([
      [0.064, 0.008, -0.067, 0.091, 0.038],
      [0.075, 0.006, -0.022, 0.108, 0.058],
      [0.083, -0.016, 0.052, 0.104, 0.062],
      [0.087, -0.044, 0.104, 0.086, 0.067],
      [0.093, -0.069, 0.13, 0.077, 0.067],
    ]),
    leather,
  )
  glove.box([0.12, 0.003, 0.021], [0.046, 0.156, 0.12], dark, 0.04, -0.1)
  glove.box([0.139, 0.012, 0.025], [0.02, 0.128, 0.084], leather, 0.05, -0.1)
  const digits: T.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const y = 0.076 - i * 0.05,
      r = [0.026, 0.027, 0.025, 0.021][i],
      reach = [0.97, 1, 0.94, 0.79][i]
    // Knuckles behind the shaft, middle phalanx around its left edge,
    // distal joint resting against the inner leather wrap.
    const skin = batch(fist, flesh)
    const section = (x: number, z: number, s: number): Section => [
      x * reach,
      y + x * 0.086,
      z * reach,
      r * s,
      r * s * 1.08,
    ]
    const joint = section(-0.041, -0.049, 1.04)
    glove.add(
      loft([
        section(0.077, -0.043, 1.04),
        section(0.043, -0.068, 1.14),
        section(-0.012, -0.069, 1.15),
        joint,
      ]),
      dark,
    )
    skin.add(
      loft([
        joint,
        section(-0.059, -0.023, 1.01),
        section(-0.065, 0.005, 0.91),
        section(-0.058, 0.034, 1),
        section(-0.035, 0.057, 0.91),
        section(-0.012, 0.063, 0.91),
        section(0.012, 0.062, 0.78),
        section(0.02, 0.058, 0.48),
      ]),
      [0xce8059, 0xca7955, 0xc27654, 0xb56747][i],
    )
    const nail = new T.SphereGeometry(1, 10, 6).toNonIndexed()
    nail
      .scale(0.54 * r, 0.45 * r, 0.17 * r)
      .rotateY(-0.12)
      .translate(-0.005 * reach, y + 0.001, 0.063 * reach + r * 0.95)
    skin.add(nail, 0xe4a281)
    digits.push(skin.finish())
  }
  glove.add(
    loft([
      [0.085, -0.047, 0.079, 0.05, 0.047],
      [0.07, -0.001, 0.091, 0.06, 0.046],
      [0.039, 0.039, 0.098, 0.046, 0.04],
    ]),
    0x82442c,
  )
  glove.finish()
  const thumb = batch(fist, flesh)
  thumb.add(
    loft([
      [0.055, 0.018, 0.095, 0.043, 0.034],
      [0.034, 0.054, 0.101, 0.039, 0.032],
      [0.008, 0.074, 0.101, 0.033, 0.032],
      [-0.028, 0.081, 0.103, 0.031, 0.031],
      [-0.057, 0.077, 0.095, 0.026, 0.026],
      [-0.065, 0.074, 0.091, 0.017, 0.019],
    ]),
    0xd98c63,
  )
  const thumbnail = new T.SphereGeometry(1, 12, 6).toNonIndexed()
  thumbnail.scale(0.021, 0.017, 0.007).rotateY(-0.24).translate(-0.038, 0.082, 0.129)
  thumb.add(thumbnail, 0xf0b292)
  const thumbMesh = thumb.finish()

  const shaft = batch(tool, hide),
    metal = batch(tool, brass)
  function collar(y: number, r: number, h: number, color: number) {
    metal.add(
      loft(
        [
          [0, y, 0, r * 0.83, r * 0.83],
          [0, y + h * 0.14, 0, r, r],
          [0, y + h * 0.86, 0, r, r],
          [0, y + h, 0, r * 0.83, r * 0.83],
        ],
        true,
      ),
      color,
    )
  }
  shaft.add(
    loft(
      [
        [0, -0.163, 0, 0.036, 0.036],
        [0, 0.235, 0, 0.042, 0.042],
      ],
      true,
    ),
    dark,
  )
  for (let i = 0; i < 5; i++) {
    const y = 0.104 + i * 0.022
    shaft.add(
      loft(
        [
          [0, y, 0, 0.041, 0.041],
          [0, y + 0.007, 0, 0.045, 0.045],
          [0, y + 0.021, 0, 0.042, 0.042],
        ],
        true,
      ),
      leather,
    )
  }
  collar(-0.173, 0.049, 0.03, bronze)
  collar(0.105, 0.046, 0.012, gold)
  collar(0.205, 0.054, 0.036, gold)
  collar(0.218, 0.056, 0.01, ink)
  metal.box([0, 0.264, 0], [0.191, 0.073, 0.065], bronze)
  metal.box([0, 0.27, 0], [0.181, 0.04, 0.074], linen)
  for (const s of [-1, 1]) {
    const x = 0.106 * s
    metal.box([0.084 * s, 0.292, 0], [0.058, 0.109, 0.064], gold, -s * 0.61)
    metal.box([x, 0.466, 0], [0.041, 0.307, 0.048], gold)
    metal.box([x, 0.465, 0.023], [0.03, 0.291, 0.012], ink)
    metal.box([x, 0.459, 0.03], [0.008, 0.247, 0.006], 0x3de4c4)
    for (const y of [0.34, 0.583]) {
      metal.box([x, y, 0], [0.052, 0.02, 0.058], bronze)
      metal.box([x, y + 0.008, 0], [0.056, 0.009, 0.062], gold)
    }
    metal.box([x, 0.633, 0], [0.049, 0.044, 0.058], linen)
    metal.box([x, 0.663, 0], [0.032, 0.032, 0.041], gold, 0.785)
  }
  for (const [r, z, c] of [
    [0.094, 0.038, gold],
    [0.075, 0.05, ink],
    [0.048, 0.062, 0x48c1ad],
  ]) {
    metal.box([0, 0.269, z], [r, r, 0.02], c, 0.785)
  }
  metal.finish()
  shaft.finish()
  const gemMaterial = new T.MeshPhongMaterial({
    color: 0x30cece,
    emissive: 0x0c857a,
    flatShading: true,
    specular: 0xffffff,
  })
  const gem = new T.Mesh(new T.OctahedronGeometry(0.048), gemMaterial)
  tool.add(gem)
  gem.scale.y = 1.94

  let prevTime = 0,
    prevDistance = 0,
    walk = 0,
    lean = 0,
    lift = 0
  return (
    aspect: number,
    time: number,
    distance: number,
    strike: number,
    day: number,
    run = 0,
    vy = 0,
    turn = 0,
  ) => {
    if (camera.aspect !== aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const dt = T.MathUtils.clamp(time - prevTime, 0, 0.08)
    const follow = 1 - Math.exp(-dt * 13)
    walk += (Math.min(1, Math.abs(distance - prevDistance) / Math.max(0.001, dt * 5)) - walk) * follow
    lean += (T.MathUtils.clamp(turn, -3, 3) - lean) * follow
    lift += (T.MathUtils.clamp(vy, -9, 9) - lift) * follow
    prevTime = time
    prevDistance = distance
    const stride = distance * 1.81,
      sway = Math.sin(stride) * walk,
      breath = Math.sin(time * 2.15)
    const progress = 1 - Math.sqrt(T.MathUtils.clamp(strike, 0, 1))
    const cast = Math.sin(progress * Math.PI) * Math.pow(1 - progress, 1.6) * 2.01
    key.intensity = 0.46 + day * 2.16
    fill.intensity = 0.55 + 0.73 * day
    rig.scale.setScalar(aspect < 1 ? 0.65 : 0.86)
    rig.position.set(
      Math.min(aspect * 0.325, 0.7) + sway * (0.016 + run * 0.011) + lean * 0.017 - cast * 0.105,
      -0.305 +
        breath * 0.005 +
        Math.cos(stride * 2) * walk * 0.014 -
        run * 0.04 -
        lift * 0.004 +
        cast * 0.057,
      -1.19 - run * 0.024 - cast * 0.095,
    )
    rig.rotation.set(-0.2 - run * 0.16, -0.25 - lean * 0.039, 0.035 + sway * 0.032 + run * 0.11)
    grip.rotation.set(-cast * 0.69 + lift * 0.007, cast * 0.32, cast * 0.28 + breath * 0.01)
    thumbMesh.rotation.z = -cast * 0.068
    for (let i = 0; i < 4; i++) digits[i].rotation.y = 0.018 * breath + cast * 0.053 * (i + 1)
    tool.rotation.z = Math.sin(progress * 37) * strike * 0.025
    gem.position.set(0, 0.45 + Math.sin(time * 2.9) * 0.016, 0)
    gem.rotation.y = time * 1.9 + progress * 6.283
    gemMaterial.emissiveIntensity = 0.75 + cast * 2 + breath * 0.12
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, camera)
    renderer.autoClear = true
  }
}
