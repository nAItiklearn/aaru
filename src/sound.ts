// Short physical cues. The tones correspond to the three hanging bells.
export function sounds() {
  let context: AudioContext | undefined, master: GainNode, water: GainNode, noise: AudioBuffer
  let muted = false
  function awake() {
    if (!context) {
      const c = (context = new AudioContext())
      master = c.createGain()
      master.gain.value = muted ? 0 : 0.45
      master.connect(c.destination)
      noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const rush = c.createBufferSource(),
        filter = c.createBiquadFilter()
      water = c.createGain()
      water.gain.value = 0
      rush.buffer = noise
      rush.loop = true
      filter.frequency.value = 850
      rush.connect(filter).connect(water).connect(master)
      rush.start()
    }
    void context.resume()
  }
  function bell(n: number) {
    const c = context
    if (!c) return
    for (const ratio of [1, 2.013, 3.17, 5.42]) {
      const o = c.createOscillator(),
        g = c.createGain(),
        now = c.currentTime
      o.frequency.value = [123, 335, 456, 587, 725][n] * ratio
      g.gain.setValueAtTime(0, now)
      g.gain.linearRampToValueAtTime(0.26 / ratio, now + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.3 / Math.sqrt(ratio))
      o.connect(g).connect(master)
      o.start()
      o.stop(now + 2.4)
    }
  }
  let step = 0
  function update(distance: number, wet: boolean, near: number) {
    const c = context
    if (!c) return
    water.gain.setTargetAtTime(0.25 * Math.exp(-near / 19), c.currentTime, 0.2)
    if (distance - step < 1.85) return
    step = distance
    const s = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      g = c.createGain()
    s.buffer = noise
    filter.frequency.value = wet ? 1300 : 400
    g.gain.setValueAtTime(0.16, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.16)
    s.connect(filter).connect(g).connect(master)
    s.start(0, Math.random(), 0.18)
  }
  return {
    awake,
    bell,
    update,
    pause: () => context?.suspend(),
    mute(value: boolean) {
      muted = value
      if (master) master.gain.value = muted ? 0 : 0.45
    },
  }
}
