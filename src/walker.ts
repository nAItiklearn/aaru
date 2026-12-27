type Floor = (x: number, z: number) => number
export class Walker {
  x = 0
  z = 40
  y = 0
  eye = 0
  yaw = 0
  pitch = -0.26
  vx = 0
  vz = 0
  vy = 0
  grace = 0
  buffer = 0
  distance = 0
  grounded = true
  floor: Floor
  keys = new Set<string>()
  constructor(floor: Floor) {
    this.floor = floor
    this.reset(0, 40)
  }
  ground(x: number, z: number) {
    const r = 0.28
    return Math.max(
      this.floor(x - r, z - r),
      this.floor(x + r, z - r),
      this.floor(x - r, z + r),
      this.floor(x + r, z + r),
    )
  }
  reset(x: number, z: number) {
    this.x = x
    this.z = z
    this.y = this.ground(x, z)
    this.eye = this.y + 1.62
    this.vx = this.vz = this.vy = this.buffer = 0
    this.grounded = true
    this.yaw = 0
    this.pitch = -0.26
  }
  step(dt: number) {
    const k = (code: string) => Number(this.keys.has(code))
    this.yaw += (k('ArrowLeft') - k('ArrowRight')) * dt * 2
    this.pitch = Math.max(
      -1.49,
      Math.min(1.49, this.pitch + (k('ArrowUp') - k('ArrowDown')) * dt * 1.55),
    )
    const f = k('KeyW') - k('KeyS'),
      s = k('KeyD') - k('KeyA')
    const speed =
      (this.y < 4 ? 3 : k('ShiftLeft') || k('ShiftRight') ? 8.6 : 5.4) / Math.max(1, Math.hypot(f, s))
    const damping = 1 - Math.exp(-dt * (this.grounded ? 23 : 9))
    const c = Math.cos(this.yaw),
      a = Math.sin(this.yaw)
    this.vx += ((s * c - f * a) * speed - this.vx) * damping
    this.vz += ((-f * c - s * a) * speed - this.vz) * damping
    this.grace = this.grounded ? 0.105 : this.grace - dt
    if (this.buffer > 0 && this.grace > 0) {
      this.vy = 8.6
      this.grounded = false
      this.grace = this.buffer = 0
    }
    this.buffer -= dt
    const ox = this.x,
      oz = this.z
    const limit = this.y + (this.grounded ? 1.001 : 0.001)
    if (this.ground(ox + this.vx * dt, oz) <= limit) this.x += this.vx * dt
    if (this.ground(this.x, oz + this.vz * dt) <= limit) this.z += this.vz * dt
    const floor = this.ground(this.x, this.z)
    this.vy -= 24 * dt
    this.y += this.vy * dt
    if (this.y <= floor || (this.grounded && this.y - floor <= 1.01)) {
      this.vy = 0
      this.y = floor
      this.grounded = true
      this.distance += Math.hypot(this.x - ox, this.z - oz)
    } else this.grounded = false
    this.eye += (this.y + 1.62 - this.eye) * (1 - Math.exp(-dt * (this.grounded ? 15 : 32)))
    this.eye = Math.max(this.y + 0.65, this.eye)
  }
}
