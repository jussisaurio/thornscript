// Test cheap repeatable commands even if no corresponding move survives the
// beam. Late reactions and cooldowns often look worthless after a single cast.
function audit(sim, { waves, wpm = 60, seed = 1, full = false } = {}) {
  const words = [...new Set([...sim.candidates().filter((x) => !x.includes(' ')), 'shoot'])]
  const loops = words.map((x) => [x])
  const free = new Set(sim.renewable(words))
  for (const a of words)
    for (const b of words) if (a !== b && (full || (free.has(a) && free.has(b)))) loops.push([a, b])
  const findings = []
  let trials = 0
  for (const wave of waves) {
    const hasWard = sim.stages?.[wave - 1].pack.some(([, , , role]) =>
      ['elder', 'king', 'guard'].includes(role)
    )
    // A trivial shield response can turn a losing one-word loop into a win.
    for (const guard of hasWard ? [false, true] : [false])
      for (const loop of loops) {
        if (guard && loop.length > 1) continue
        const samples = []
        const trial = (variant, speed, seconds) => {
          trials++
          return sim.run(loop, { wave, variant, seed: seed + variant, wpm: speed, seconds, guard })
        }
        // Never screen out single commands on the strength of one layout.
        // Pairs must first clear or stall the selected wave at the requested speed.
        const first = trial(0, wpm, 90)
        if (loop.length > 1 && (!first.life || !first.casts)) continue
        samples.push(first)
        for (const speed of new Set([wpm, Math.max(10, wpm - 20), Math.min(200, wpm + 20)])) {
          for (let variant = 0; variant < 3; variant++) {
            if (!variant && speed === wpm) continue
            samples.push(trial(variant, speed, 90))
          }
        }
        const wins = samples.filter((r) => r.win)
        const stalls = samples.filter((r) => !r.win && r.life && r.seconds >= 90)
        if (!(wins.length || stalls.length) || !samples.some((r) => r.casts)) continue
        findings.push({
          wave,
          loop,
          guard,
          total: samples.length,
          wins: wins.length,
          perfect: wins.filter((r) => r.low === 5).length,
          stalls: stalls.length,
          untouched: stalls.filter((r) => r.low === 5).length,
          free: loop.every((x) => free.has(x)),
          samples,
        })
      }
  }
  findings.sort(
    (a, b) =>
      b.stalls - a.stalls ||
      a.loop.length - b.loop.length ||
      b.wins - a.wins ||
      b.perfect - a.perfect
  )
  return { trials, loops: loops.length, findings }
}
function reportAudit({ trials, loops, findings }) {
  console.log(
    `Short-loop audit: ${loops} loops, ${trials} trials, ${findings.length} wave-specific leads. Stalls survive 90s without a clear.`
  )
  if (findings.length)
    console.table(findings.map(({ samples, loop, ...r }) => ({ ...r, loop: loop.join(' → ') })))
}
module.exports = { audit, reportAudit }
