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
if (replay) {
  const loop = replay.split(',').map((s) => s.trim())
  console.log(JSON.stringify(sim.run(loop, { seed, wpm, wave, trace: true }), null, 2))
  process.exit()
}
let runs = 0
function run(loop, options = {}) {
  runs++
  return sim.run(loop, { seed, wpm, wave, ...options })
}
const phrases = sim.candidates()
const loops = []
function evaluate(loop) {
  const trial = run(loop)
  loops.push({ loop, trial })
}
function rank(a, b) {
  const x = a.trial,
    y = b.trial
  return (
    y.win - x.win ||
    y.damage - x.damage ||
    y.low - x.low ||
    x.misses - y.misses ||
    x.seconds - y.seconds
  )
}
for (const text of phrases) evaluate([text])
for (const a of phrases) for (const b of phrases) if (a !== b) evaluate([a, b])
// Expand promising openers. Limit each opener so near-identical winners
// cannot crowd every other family out of the three-spell search.
const openers = new Set()
for (const { loop } of [...loops].sort(rank)) {
  if (loop.length !== 2 || openers.has(loop[0])) continue
  openers.add(loop[0])
  for (const c of phrases) if (!loop.includes(c)) evaluate([...loop, c])
  if (openers.size === 10) break
}
loops.sort(rank)
const speeds = [...new Set([Math.max(10, wpm - 20), wpm, Math.min(200, wpm + 20)])]
const shortlist = []
for (const length of [1, 2, 3]) {
  const seen = new Set()
  for (const candidate of loops) {
    const { loop, trial } = candidate
    if (loop.length !== length || !trial.win || seen.has(loop[0])) continue
    seen.add(loop[0])
    const trials = []
    for (const speed of speeds)
      for (let variant = 0; variant < 3; variant++) {
        // Reset each wave to five hearts. This measures each encounter independently.
        for (let w = 1; w <= sim.waveCount; w++)
          trials.push(run(loop, { wpm: speed, variant, wave: w, seed: seed + variant }))
      }
    const wins = trials.filter((t) => t.win)
    shortlist.push({
      ...candidate,
      wins: wins.length,
      total: trials.length,
      perfect: wins.filter((t) => t.low === 5).length,
      trials,
    })
    if (seen.size === 10) break
  }
}
shortlist.sort((a, b) => b.wins - a.wins || b.perfect - a.perfect || rank(a, b))
const summary = {
  seed,
  wave,
  wpm,
  speeds,
  phrases: phrases.length,
  loops: loops.length,
  runs,
  winsByPeriod: [1, 2, 3].map(
    (n) => loops.filter((r) => r.trial.win && r.loop.length === n).length
  ),
}
if (args.includes('--json')) {
  console.log(JSON.stringify({ summary, shortlist, screen: loops }, null, 2))
} else {
  console.log(
    'Searched',
    summary.loops,
    'loops from',
    phrases.length,
    'phrases in',
    runs,
    'simulations.'
  )
  console.log('Screen: wave', wave, 'at', wpm, 'WPM. Wins by loop length:', summary.winsByPeriod)
  console.log(
    `Validation: three layouts × ${sim.waveCount} waves ×`,
    speeds.join('/'),
    'WPM. Perfect = no hearts lost.'
  )
  for (const n of [1, 2, 3]) {
    console.log('\n' + n + '-phrase loops')
    const rows = shortlist.filter((r) => r.loop.length === n).slice(0, 5)
    if (!rows.length) console.log('  No clear in the initial screen.')
    for (const r of rows)
      console.log(
        ' ',
        r.wins + '/' + r.total,
        'wins,',
        r.perfect,
        'perfect |',
        r.trial.seconds + 's screen |',
        r.loop.join(' → ')
      )
  }
}
