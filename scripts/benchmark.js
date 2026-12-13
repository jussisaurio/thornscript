// Fixed workloads. Compare medians on the same machine, outside the test runner.
const { createSimulator } = require('./simulator')
const { search } = require('./search')
const { profiles } = require('./players')
const sim = createSimulator()
const waves = [1, 5, 12, 16, 20, sim.waveCount]
function benchmark(name, run) {
  const expected = run()
  const samples = []
  for (let i = 0; i < 5; i++) {
    const start = performance.now()
    const result = run()
    samples.push(performance.now() - start)
    if (expected !== result) throw Error(name + ' is not repeatable')
  }
  console.log(name, samples.sort((a, b) => a - b)[2].toFixed(1), 'ms', expected)
}
console.log(process.version, process.platform, process.arch)
benchmark('60 fixed loops', () => {
  let damage = 0
  for (let seed = 1; seed <= 10; seed++)
    for (const wave of waves) damage += sim.run(['zap', 'reflect'], { wave, seed }).damage
  return damage
})
benchmark(waves.length * profiles.length + ' reactive players', () => {
  let damage = 0
  for (const wave of waves)
    for (const player of profiles) damage += sim.run([], { wave, player }).damage
  return damage
})
benchmark('Ironworks search', () => search(sim, { wave: 16, width: 6, depth: 4 }).expanded)
