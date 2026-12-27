export const phrases = [
  [1, 3],
  [2, 1, 3],
  [3, 1, 2, 1],
]
export class Echo {
  stage = 0
  index = 0
  cue = 0
  next = 0
  phase: 'idle' | 'listen' | 'answer' | 'retry' | 'restored' = 'idle'
  get phrase() {
    return phrases[this.stage] ?? []
  }
  get complete() {
    return this.stage === phrases.length
  }
  get reverse() {
    return this.stage === 2
  }
  start(t: number, delay = 0.52) {
    if (this.complete) return
    this.phase = 'listen'
    this.index = this.cue = 0
    this.next = t + delay
  }
  update(t: number) {
    if ((this.phase === 'listen' || this.phase === 'retry') && t >= this.next) {
      this.phase = 'listen'
      if (this.cue === this.phrase.length) {
        this.phase = 'answer'
        return 0
      }
      this.next = t + 0.77
      return this.phrase[this.cue++]
    }
    return 0
  }
  hit(n: number, t: number) {
    if (this.phase !== 'answer') return 'wait'
    if (n !== this.phrase[this.reverse ? this.phrase.length - 1 - this.index : this.index]) {
      this.start(t, 1.45)
      this.phase = 'retry'
      return 'miss'
    }
    this.index++
    if (this.index < this.phrase.length) return 'note'
    this.stage++
    if (this.complete) {
      this.phase = 'restored'
      return 'restore'
    }
    this.start(t, 1.3)
    return 'save'
  }
}
