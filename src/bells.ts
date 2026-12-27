import * as T from 'three'
import { kit } from './landmarks'
import { terrain } from './world'
export function bells(scene: T.Scene) {
  const colors = [0xff8b44, 0x45e4dc, 0xb995ff]
  const lamps = colors.map((color, i) => {
    const x = (i - 1) * 2.9
    const b = kit()
    b.box(0, 3.8, 0, 0.13, 4.2, 0.13, 0x743f30)
    b.box(0, 1.65, 0, 0.32, 0.7, 0.32, 0xead399)
    for (let j = 0; j < 6; j++) {
      const w = [1.92, 1.6, 1.43, 1.32, 1.2, 0.79][j]
      b.box(
        0,
        j * 0.285 - 0.45,
        0,
        w,
        0.31,
        w,
        j === 0 || j === 4 ? 0xfbc04d : j === 1 ? 0x823b22 : 0xc4762e,
      )
    }
    b.box(0, -0.85, 0, 0.46, 0.4, 0.46, 0x583132)
    b.box(0, -1.26, 0, 0.69, 0.69, 0.35, color, 0.785)
    const bell = b.finish(scene)
    bell.position.set(x, 10.5, -12)
    const tile = new T.Mesh(new T.BoxGeometry(0.87, 0.87, 0.22), new T.MeshBasicMaterial({ color }))
    tile.rotation.z = Math.PI / 4
    tile.position.set(0, 0.24, 0.77)
    bell.add(tile)
    for (let j = 0; j <= i; j++) {
      const mark = new T.Mesh(
        new T.BoxGeometry(0.097, 0.35, 0.07),
        new T.MeshBasicMaterial({ color: 0x351f2a }),
      )
      mark.position.set((j - i * 0.5) * 0.18, 0.23, 0.91)
      bell.add(mark)
    }
    const lamp = new T.PointLight(color, 0, 7)
    lamp.position.set(x, 10.5, -10.4)
    scene.add(lamp)
    return { lamp, bell, tile, hit: -10, color }
  })
  const motes = new T.InstancedMesh(new T.OctahedronGeometry(0.09), new T.MeshBasicMaterial(), 300)
  const matrix = new T.Matrix4()
  motes.frustumCulled = false
  const garden = kit()
  for (let j = 0; j < 300; j++) {
    motes.setColorAt(j, new T.Color([0xffec78, 0x91ffeb, 0xffaf8e][j % 3]))
    const x = (j % 2 ? 1 : -1) * (2.7 + Math.abs(Math.sin(6 * j)) * 6),
      z = -15 + ((j * 7.43) % 14)
    const y = terrain(x, z)
    if (y < 5 || x < -5) continue
    garden.box(x, y + 0.26, z, 0.075, 0.54, 0.075, 0x68912d)
    garden.box(x, y + 0.53, z, 0.22, 0.24, 0.22, j % 3 ? 0xffca66 : 0xff897e)
  }
  const flowers = garden.finish(scene)
  scene.add(motes)
  return {
    ring(n: number, t: number) {
      lamps[n - 1].hit = t
    },
    update(t: number, rise: number) {
      for (const l of lamps) {
        const age = t - l.hit,
          flash = Math.max(0, 1 - age * 2)
        l.lamp.intensity = flash * 54
        l.tile.material.color.set(l.color).lerp(new T.Color(0xffffff), flash)
        l.tile.scale.setScalar(1 + flash * 0.51)
        l.bell.rotation.z = 0.22 * Math.sin(age * 12) * Math.exp(-age * 3)
      }
      flowers.position.y = -1 + T.MathUtils.smoothstep(rise, 0, 1.8)
      motes.visible = rise > 0
      if (!motes.visible) return
      for (let j = 0; j < 300; j++) {
        const f = (t * 0.27 + j * 0.071) % 1
        const z = -10 - (j % 34)
        const x = Math.sin(j * 317) * Math.min(11, rise * 4) + Math.cos(j + t)
        const size = Math.sin(f * Math.PI) * (rise < 4 ? 1.45 : 0.56)
        matrix.makeScale(size, size, size).setPosition(x, Math.max(6, terrain(x, z)) + f * 7, z)
        motes.setMatrixAt(j, matrix)
      }
      motes.instanceMatrix.needsUpdate = true
    },
  }
}
