import * as T from 'three'
import type { Walker } from './walker'
export type Target = { x: number; z: number; name: string }
export function guide() {
  const el = document.getElementById('pointer')!,
    arrow = document.getElementById('arrow')!,
    range = document.getElementById('range')!,
    warning = document.getElementById('warning')!
  const projection = new T.Vector3()
  let last = Infinity,
    away = 0,
    until = 0,
    previous = ''
  return (
    p: Walker,
    camera: T.PerspectiveCamera,
    target: Target | null,
    height: number,
    t: number,
    dt: number,
    locked: boolean,
  ) => {
    el.hidden = !target
    if (!target) {
      warning.textContent = ''
      previous = ''
      return
    }
    const dx = target.x - p.x,
      dz = target.z - p.z,
      d = Math.hypot(dx, dz)
    const bearing = Math.atan2(dx, -dz) + p.yaw
    const diff = Math.atan2(Math.sin(bearing), Math.cos(bearing))
    if (target.name !== previous) {
      previous = target.name
      away = until = 0
      last = d
    }
    away = Math.max(0, away + (d - last) * (d > last ? 1 : 2))
    last = d
    if (away > 3.6 && d > 6) {
      until = t + 3
      away = 0
    }
    warning.textContent = locked
      ? 'Pass sealed  ·  Finish the marked mission first'
      : until > t
        ? 'Wrong way  ·  ' +
          (Math.abs(diff) > 2.3 ? 'Turn around' : diff < 0 ? 'Bear left' : 'Bear right') +
          ' toward ' +
          target.name
        : ''
    camera.updateMatrixWorld()
    projection.set(target.x, height + 1.9, target.z).project(camera)
    const edge = Math.abs(diff) > ((camera.fov * Math.PI) / 360) * camera.aspect || projection.z > 1
    const left = edge ? (diff > 0 ? 90 : 10) : T.MathUtils.clamp(50 + 50 * projection.x, 10, 90)
    el.style.left = left + '%'
    el.style.top = (edge ? 48 : T.MathUtils.clamp(50 - 50 * projection.y, 26, 61)) + '%'
    arrow.textContent = edge ? (diff > 0 ? '▶' : '◀') : '◆'
    range.textContent = Math.ceil(d) + ' m'
    el.hidden = d < 3.1
  }
}
