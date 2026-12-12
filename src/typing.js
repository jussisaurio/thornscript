// Gross speed over the last 15 seconds of active play. Only text inserted
// from the keyboard counts. Pausing, pasting and pressing Enter add no keys.
class TypingSpeed {
  constructor() {
    this.reset()
  }
  reset() {
    this.seconds = 0
    this.keys = []
    this.total = 0
    this.started = false
  }
  insert(event) {
    if (event?.inputType !== 'insertText' || !event.data || event.isComposing) return
    this.started = true
    for (const c of event.data) {
      this.keys.push(this.seconds)
      this.total++
    }
  }
  advance(dt) {
    if (!this.started) return
    this.seconds += dt
    while (this.keys.length && this.keys[0] < this.seconds - 15) this.keys.shift()
  }
  get live() {
    return Math.round((12 * this.keys.length) / Math.max(3, Math.min(15, this.seconds)))
  }
  get average() {
    return Math.round((12 * this.total) / Math.max(3, this.seconds))
  }
}
const manaEvery = 3
const manaCap = 2
function cleanCast() {
  bestStreak = Math.max(bestStreak, ++streak)
  if (streak % manaEvery === 0 && progress.mana < manaCap) {
    progress.mana++
    float(178, -215, '+1 Typo Mana', cyan)
  }
}
if (typeof module !== 'undefined') module.exports = { TypingSpeed }
