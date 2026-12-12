// Illustrative player assumptions, not measurements. Each vocabulary is
// ordered by preference. The driver filters it against the scene at decision
// time, then the world keeps moving for every typed character.
const basics = ['break shield', 'reflect', 'throw rock', 'fire enemy', 'throw barrel', 'shoot']
const regular = [
  'burn vines',
  'reflect',
  'reverse',
  'harvest spores',
  'grow seeds',
  'steal fire',
  'shatter shield',
  'zap heart',
  'break shell',
  'charge crystal',
  'blast crystal',
  'take flute',
  'play flute',
  'oil',
  'burn enemy',
  'rain',
  'volt',
  'throw big stone',
  ...basics,
]
const practiced = [
  'vent steam',
  'reverse belt',
  'slam piston',
  'burn vines',
  'ring bell',
  'take bell',
  'absorb',
  'reverse',
  'zap heart',
  'break shell',
  'charge crystal',
  'blast crystal',
  'harvest spores',
  'grow seeds',
  'burn vines',
  'feed mole',
  'take berry',
  'play flute',
  'take flute',
  'overload',
  'take battery',
  'steal fire',
  ...regular,
]
const profiles = [
  { wpm: 30, think: 1.9, typo: 0.12, vocabulary: basics },
  { wpm: 45, think: 1.25, typo: 0.09, vocabulary: regular },
  { wpm: 60, think: 0.85, typo: 0.06, vocabulary: practiced },
  { wpm: 90, think: 0.55, typo: 0.04, vocabulary: practiced },
]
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
