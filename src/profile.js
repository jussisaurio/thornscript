// DevTools only. No observer, timers or frame allocations on a normal run.
function createFrameProfile(capacity = 600) {
  const columns = ['frame', 'simulation', 'hud', 'draw', 'bot']
  const samples = columns.map(() => new Float64Array(capacity))
  let count = 0
  return {
    get castCount() {
      return casts
    },
    record(delta, start, simulated, hud, drawn, end) {
      const i = count++ % capacity
      samples[0][i] = delta
      samples[1][i] = simulated - start
      samples[2][i] = hud - simulated
      samples[3][i] = drawn - hud
      samples[4][i] = end - drawn
    },
    reset() {
      count = 0
    },
    report() {
      const frames = Math.min(count, capacity)
      const result = { frames }
      if (!frames) return result
      const intervals = samples[0].subarray(0, frames)
      result.fps = +((1000 * frames) / intervals.reduce((sum, ms) => sum + ms, 0)).toFixed(1)
      result.overBudget = intervals.filter((ms) => ms > 20).length
      for (const [i, key] of columns.entries()) {
        const times = samples[i].slice(0, frames).sort()
        const percentile = (p) => +times[Math.ceil(frames * p) - 1].toFixed(3)
        result[key] = { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99) }
      }
      return result
    },
  }
}
const frameProfile =
  window.location && new URLSearchParams(window.location.search).get('profile') === '1'
    ? (window.thornPerf = createFrameProfile())
    : null
