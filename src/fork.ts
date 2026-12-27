import * as T from 'three'
import { kit } from './landmarks'
export function fork(renderer: T.WebGLRenderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.01, 10)
  const light = new T.DirectionalLight(0xffebc2, 2.1)
  light.position.set(-2, 5, 3)
  scene.add(new T.HemisphereLight(0xe0faff, 0xb48e96, 1.65), light)
  const { box, finish } = kit()
  const dark = 0x392632,
    skin = 0xd99060,
    glove = 0x683a2e,
    blue = 0x175660,
    brass = 0xffbe51,
    patina = 0x32878a
  // Layered linen cuff, leather wrist brace and articulated grip.
  for (let i = 0; i < 9; i++) {
    box(
      i * 0.028,
      -0.035 - i * 0.038,
      0.02 + i * 0.055,
      0.18 + i * 0.008,
      0.19 + i * 0.006,
      0.091,
      [glove, glove, dark, brass, blue, patina, blue, dark, blue][i],
      -0.34,
    )
  }
  for (let i = 0; i < 4; i++) {
    box(-0.074, -0.086 + 0.044 * i, 0.073, 0.135, 0.041, 0.077, i % 2 ? skin : 0xf2b682)
    box(-0.133, -0.086 + 0.044 * i, 0.026, 0.044, 0.044, 0.074, glove)
  }
  box(0.002, 0.021, 0.094, 0.065, 0.123, 0.07, skin, -0.73)
  box(0.11, -0.184, 0.249, 0.106, 0.095, 0.025, brass, 0.78)
  box(0.11, -0.184, 0.268, 0.067, 0.061, 0.023, 0x61fcef, 0.78)
  box(-0.078, 0.043, 0, 0.075, 0.53, 0.074, dark)
  for (let i = 0; i < 9; i++)
    box(-0.078, 0.102 + i * 0.024, 0, 0.083, 0.012, 0.084, i % 4 ? glove : brass, 0.1)
  box(-0.078, 0.289, 0, 0.265, 0.085, 0.077, blue)
  box(-0.078, 0.316, 0, 0.276, 0.028, 0.086, brass)
  for (const sign of [-1, 1]) {
    const x = -0.078 + sign * 0.108
    box(x, 0.494, 0, 0.047, 0.352, 0.058, blue)
    box(x + sign * 0.021, 0.497, 0.03, 0.012, 0.356, 0.019, brass)
    box(x, 0.662, 0, 0.055, 0.043, 0.065, brass)
    box(x, 0.701, 0, 0.033, 0.062, 0.043, patina)
    box(x, 0.73, 0, 0.027, 0.027, 0.028, 0x98ffff, 0.785)
  }
  box(-0.078, 0.304, 0.065, 0.105, 0.105, 0.049, brass, 0.785)
  box(-0.078, 0.304, 0.097, 0.068, 0.068, 0.025, patina, 0.785)
  const hand = finish(scene)
  const jewel = new T.Mesh(
    new T.OctahedronGeometry(0.056),
    new T.MeshBasicMaterial({ color: 0x8cfff9 }),
  )
  hand.add(jewel)
  jewel.scale.y = 1.72
  return (aspect: number, time: number, distance: number, strike: number, day: number) => {
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    light.intensity = 0.46 + day * 1.87
    const sway = Math.sin(distance * 1.8)
    hand.position.set(
      Math.min(aspect * 0.354, 0.65) + sway * 0.018,
      -0.36 + 0.013 * Math.sin(time * 2) + 0.012 * sway * sway,
      -1.18,
    )
    hand.rotation.set(-0.25 - strike * 0.68, -0.41, -0.28 + 0.035 * sway + strike * 0.52)
    if (aspect < 1) hand.scale.setScalar(0.53)
    else hand.scale.setScalar(0.76)
    jewel.position.set(-0.078, 0.49 + 0.024 * Math.sin(time * 3), 0)
    jewel.rotation.y = time * 2
    jewel.scale.x = 1 + strike
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, camera)
    renderer.autoClear = true
  }
}
