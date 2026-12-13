// Search short ordered rule lists. State search proposes room-specific spells,
// including follow-ups that aren't legal at spawn. Keep defensive options even
// when the room starts quietly. Always play the whole policy through the parser.
const { search, score, diverse } = require('./search')

function findPolicies(sim, { wave, seed = 1, wpm = 60, width = 6, depth = 3 }) {
  const { candidates, setups } = search(sim, { wave, seed, wpm, width, depth })
  const words = new Set(['@reply', 'reflect', 'break shield', 'zap'])
  for (const { loop } of candidates.slice(0, width)) for (const word of loop) words.add(word)
  for (const pair of setups.slice(0, width)) for (const word of pair) words.add(word)

  const tested = new Map()
  const run = (priority, variant, speed) =>
    sim.run([], { priority, wave, seed: seed + variant, variant, wpm: speed, seconds: 90 })
  let beam = [[]]
  for (let d = 0; d < depth; d++) {
    const rows = []
    for (const list of beam) {
      for (const word of words) {
        if (list.includes(word)) continue
        // Both directions matter. A reaction behind an always-ready attack
        // will never fire, while the same reaction in front can carry a room.
        for (const priority of [
          [word, ...list],
          [...list, word],
        ]) {
          const key = priority.join(',')
          if (tested.has(key)) continue
          const trial = run(priority, 0, wpm)
          const value = score(trial) - priority.length - trial.misses
          const row = { priority, value, trial }
          tested.set(key, row)
          if (trial.usedRules.length === priority.length) rows.push(row)
        }
      }
    }
    rows.sort((a, b) => b.value - a.value)
    beam = diverse(rows, width, (r) => r.priority[0]).map((r) => r.priority)
  }
  const finalists = diverse(
    [...tested.values()]
      .filter((r) => r.trial.usedRules.length === r.priority.length)
      .sort((a, b) => b.value - a.value),
    width,
    (r) => r.priority[0]
  )
  const speeds = new Set([Math.max(10, wpm - 20), wpm, Math.min(200, wpm + 20)])
  const results = finalists.map(({ priority, trial }) => {
    const samples = []
    for (const speed of speeds)
      for (let variant = 0; variant < 3; variant++)
        samples.push(variant === 0 && speed === wpm ? trial : run(priority, variant, speed))
    return {
      priority,
      wins: samples.filter((r) => r.win).length,
      perfect: samples.filter((r) => r.win && r.low === 5).length,
      stalls: samples.filter((r) => !r.win && r.life && r.seconds >= 90).length,
      trials: samples.length,
    }
  })
  results.sort(
    (a, b) => b.wins - a.wins || b.perfect - a.perfect || a.priority.length - b.priority.length
  )
  return { wave, screened: tested.size, results }
}
module.exports = { findPolicies }
