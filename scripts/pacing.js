// Compare attention windows with the existing fallible player profiles.
const sim = require('./simulator').createSimulator()
const { measurePlayers, profiles } = require('./players')
const waves = sim.stages.map((_, i) => i + 1)
const trials = measurePlayers(sim, waves)
const rows = waves.map((wave) => {
  const opening = sim.observeOpening(wave)
  const clearCounts = trials.filter((r) => r.wave === wave).map((r) => r.clears)
  return { ...opening, clears: clearCounts.join('/') }
})
console.log(
  'Seconds from combat start with no input. Clears out of six at ' +
    profiles.map((p) => p.wpm).join('/') +
    ' WPM in separate trials.'
)
console.table(rows)
