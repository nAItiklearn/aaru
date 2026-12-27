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
  previousX = 0
  previousZ = 40
  previousEye = 0
  boots = false
  lean = 0
  run = 0
  private eyeSpeed = 0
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
    this.previousEye = this.eye = this.y + 1.62
    this.previousX = x
    this.previousZ = z
    this.lean = this.eyeSpeed = this.run = this.grace = 0
    this.vx = this.vz = this.vy = this.buffer = 0
    this.grounded = true
    this.yaw = 0
    this.pitch = -0.26
  }
  step(dt: number) {
    this.previousX = this.x
    this.previousZ = this.z
    this.previousEye = this.eye
    const k = (code: string) => Number(this.keys.has(code))
    this.yaw += (k('ArrowLeft') - k('ArrowRight')) * dt * 2
    this.pitch = Math.max(
      -1.49,
      Math.min(1.49, this.pitch + (k('ArrowUp') - k('ArrowDown')) * dt * 1.55),
    )
    const f = k('KeyW') - k('KeyS'),
      s = k('KeyD') - k('KeyA')
    const speed =
      (this.y < 4 ? 3 : k('ShiftLeft') || k('ShiftRight') ? (this.boots ? 10.5 : 8.6) : 5.4) /
      Math.max(1, Math.hypot(f, s))
    const damping = 1 - Math.exp(-dt * (this.grounded ? (f || s ? 28 : 38) : 13))
    const c = Math.cos(this.yaw),
      a = Math.sin(this.yaw)
    this.vx += ((s * c - f * a) * speed - this.vx) * damping
    this.vz += ((-f * c - s * a) * speed - this.vz) * damping
    this.grace = this.grounded ? 0.125 : this.grace - dt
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
    else this.vx = 0
    if (this.ground(this.x, oz + this.vz * dt) <= limit) this.z += this.vz * dt
    else this.vz = 0
    const floor = this.ground(this.x, this.z)
    this.vy -= 24 * dt
    this.y += this.vy * dt
    if (this.y <= floor || (this.grounded && this.y - floor <= 1.01)) {
      this.vy = 0
      this.y = floor
      this.grounded = true
      this.distance += Math.hypot(this.x - ox, this.z - oz)
    } else this.grounded = false
    // Smooth one-block steps without delaying collision. The critically damped
    // spring retains vertical speed for a small compression on landing.
    const rate = this.grounded ? 22 : 44
    const offset = this.eye - this.y - 1.62
    const impulse = this.eyeSpeed + rate * offset
    const decay = Math.exp(-rate * dt)
    this.eyeSpeed = (this.eyeSpeed - rate * impulse * dt) * decay
    this.eye = Math.max(this.y + 0.52, this.y + 1.62 + (offset + impulse * dt) * decay)
    this.lean += (-(this.vx * c - this.vz * a) * 0.0028 - this.lean) * (1 - Math.exp(-dt * 10))
    const sprint = Math.max(0, Math.min(1, (Math.hypot(this.vx, this.vz) - 5.5) / 3.1))
    this.run += (sprint - this.run) * (1 - Math.exp(-dt * 7))
  }
}
