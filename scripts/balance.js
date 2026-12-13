const { createSimulator } = require('./simulator')
const sim = createSimulator()
const args = process.argv.slice(2)
function option(name, fallback) {
  const value = args.find((a) => a.startsWith('--' + name + '='))
  return value ? value.slice(name.length + 3) : fallback
}
const seed = Number(option('seed', 1)),
  wpm = Number(option('wpm', 60))
const wave = Number(option('wave', 1))
if (
  !Number.isInteger(wave) ||
  wave < 1 ||
  wave > sim.waveCount ||
  !Number.isInteger(seed) ||
  !Number.isFinite(wpm) ||
  wpm < 10 ||
  wpm > 200
)
  throw Error(`Use --wave=1..${sim.waveCount}, --seed=integer and --wpm=10..200`)
const replay = option('replay', '')
const { search, validate, score, diverse } = require('./search')
const guard = args.includes('--guard')
const priority = option('priority')
if (priority !== undefined) {
  const rules = priority.split(',').map((s) => s.trim())
  if (rules.some((x) => !x) || guard || replay) throw Error('Use a single nonempty priority list')
  console.log(
    JSON.stringify(
      sim.run([], { wave, seed, wpm, priority: rules, trace: true, seconds: 90 }),
      null,
      2
    )
  )
  return
}
if (replay) {
  const loop = replay.split(',').map((s) => s.trim())
  if (loop.some((x) => !x)) throw Error('Empty command in replay')
  const result = args.includes('--matrix')
    ? validate(sim, loop, { seed, wpm, guard })
    : sim.run(loop, { seed, wpm, wave, trace: true, guard })
  console.log(JSON.stringify(result, null, 2))
  process.exit()
}
const policies = args.includes('--policies')
const width = Number(option('width', policies ? 6 : 12)),
  depth = Number(option('depth', policies ? 3 : 5))
if (![width, depth].every((n) => Number.isSafeInteger(n) && n > 0))
  throw Error('Use positive integral width and depth')
const waves = option('wave') ? [wave] : Array.from({ length: sim.waveCount }, (_, i) => i + 1)
if (policies) {
  const { findPolicies } = require('./policies')
  const rows = waves.map((wave) => findPolicies(sim, { wave, seed, wpm, width, depth }))
  if (args.includes('--json')) console.log(JSON.stringify(rows))
  else
    for (const { wave, screened, results } of rows) {
      console.log(sim.stages[wave - 1].name, screened, 'policies screened')
      console.table(results.map((r) => ({ ...r, priority: r.priority.join(' > ') })))
    }
  return
}
if (args.includes('--players')) {
  const { measurePlayers } = require('./players')
  const rows = measurePlayers(sim, waves, seed, !args.includes('--no-perks'))
  if (args.includes('--json')) console.log(JSON.stringify(rows))
  else console.table(rows)
  return
}
const { audit, reportAudit } = require('./audit')
const auditOnly = args.includes('--audit')
const risks = audit(sim, { waves, wpm, seed, full: auditOnly })
if (!args.includes('--json')) reportAudit(risks)
if (auditOnly) {
  if (args.includes('--json')) console.log(JSON.stringify(risks))
  process.exitCode = 0
  return
}
const pool = new Map()
const stats = { expanded: 0, merged: 0, ticks: 0, trials: 0 }
for (const w of waves) {
  const result = search(sim, { wave: w, width, depth, seed, wpm })
  for (const k of ['expanded', 'merged', 'ticks']) stats[k] += result[k]
  function add(loop, setup) {
    const id = loop.join(',')
    if (!pool.has(id)) pool.set(id, { loop, waves: new Set(), setup: false })
    const row = pool.get(id)
    row.waves.add(w)
    row.setup ||= setup
  }
  for (const { loop } of result.candidates) add(loop, false)
  for (const loop of result.setups) add(loop, true)
}
// Give short loops and newly unlocked reactions their own promotion slots.
// Rank on partial progress even if every replay lost.
function promote(rows, limit) {
  rows.sort((a, b) => b.value - a.value)
  const out = new Set()
  for (const filter of [
    (r) => r.loop.length === 1,
    (r) => r.setup,
    (r) => r.loop.length === 2 && !r.setup,
    (r) => r.loop.length > 2,
  ]) {
    for (const row of diverse(rows.filter(filter), limit, (r) => r.loop[0])) out.add(row)
  }
  return [...out]
}
function measure(loop, guard, w, variant) {
  stats.trials++
  return score(sim.run(loop, { wave: w, wpm, variant, seed: seed + variant, guard }))
}
const screen = []
for (const { loop, waves: origins, setup } of pool.values()) {
  for (const guard of [false, true]) {
    const values = [...origins].map((w) => measure(loop, guard, w, 0))
    screen.push({ loop, guard, setup, value: Math.max(...values) })
  }
}
const cross = promote(screen, 12).map((row) => {
  let value = 0
  for (let w = 1; w <= sim.waveCount; w++) value += measure(row.loop, row.guard, w, 1)
  return { ...row, value: value / sim.waveCount }
})
const results = []
for (const { loop } of promote(cross, 3)) {
  for (const guard of [false, true]) {
    const report = validate(sim, loop, { wpm, seed, guard })
    stats.trials += report.total
    results.push(report)
  }
}
results.sort((a, b) => b.wins - a.wins || b.perfect - a.perfect || b.score - a.score)
if (args.includes('--json')) console.log(JSON.stringify({ stats, risks, screen, cross, results }))
else {
  console.log(
    `${stats.expanded} branches, ${stats.merged} merged, ${pool.size} loops, ${stats.trials} replays`
  )
  console.table(
    results.map((r) => ({
      loop: r.loop.join(' → '),
      ward: r.guard ? 'break' : 'ignore',
      wins: r.wins + '/' + r.total,
      perfect: r.perfect,
      kills: Math.round(100 * r.kills) + '%',
      damage: Math.round(100 * r.damage) + '%',
      keys: (r.keys / r.total).toFixed(1),
      spent: (r.spent / r.total).toFixed(1),
    }))
  )
}
