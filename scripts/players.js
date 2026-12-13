const { profiles } = require('../src/players')
function measurePlayers(sim, waves, seed = 1, simulateRewards = true) {
  const rows = []
  for (const wave of waves)
    for (const player of profiles) {
      const trials = []
      for (let i = 0; i < 6; i++)
        trials.push(
          sim.run([], {
            wave,
            seed: seed + i,
            variant: i % 3,
            player,
            simulateRewards,
            seconds: 90,
          })
        )
      const avg = (field) =>
        Number((trials.reduce((n, r) => n + r[field], 0) / trials.length).toFixed(1))
      rows.push({
        wave,
        name: sim.stages[wave - 1].name,
        wpm: player.wpm,
        clears: trials.filter((r) => r.win).length,
        unhurt: trials.filter((r) => r.win && r.low === 5).length,
        hearts: avg('life'),
        seconds: avg('seconds'),
        typos: avg('typos'),
        misses: avg('misses'),
      })
    }
  return rows
}
module.exports = { profiles, measurePlayers }
