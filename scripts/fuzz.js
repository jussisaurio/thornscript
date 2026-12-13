// Reproduce a failure with node scripts/fuzz.js SEED ROUNDS.
const assert = require('node:assert/strict')
const Graph = require('../src/spells')
const { createSimulator } = require('./simulator')
function fuzz(seed = 404, rounds = 120) {
  let state = seed >>> 0
  const int = (n) =>
    (((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) * n) / 4294967296) | 0
  const pick = (a) => a[int(a.length)]
  const sim = createSimulator()
  const vocabulary = sim.candidates()
  const mutate = (s) => {
    const i = int(s.length + 1)
    return pick([
      s.slice(0, i) + s.slice(i + 1),
      s.toUpperCase(),
      s + ' at ' + pick(['king', 'shield', 'closest enemy', 'orb']),
      s.slice(0, i) + pick(['x', '  ', '-', '🔥', '\t', '0', '!']) + s.slice(i),
      s,
      s,
    ])
  }
  let inputs = 0
  for (let i = 0; i < rounds; i++) {
    const wave = 1 + (i % sim.waveCount)
    const stage = sim.stages[wave - 1]
    const graph = new Graph()
    const commands = []
    try {
      for (const [noun, x] of stage.items) graph.add(noun, x)
      graph.add('enemy', 800)
      for (const control of stage.controls || []) graph.add(control, 550)
      for (let j = 0; j < 20; j++) {
        const entries = [...graph.nodes.values()]
        if (entries.length && int(4) === 0) graph.remove(pick(entries))
        else
          graph.add(
            pick([
              'orb',
              'stone',
              'shield',
              'barrel',
              'rain',
              'scrap',
              'fire',
              'battery',
              'seeds',
              'rush',
            ]),
            int(1200)
          )
        const choices = [...graph.choices().keys()]
        const word = mutate(int(3) ? pick(choices) : pick(vocabulary))
        inputs++
        const action = graph.resolve(word) || graph.repair(word)
        if (action?.target) assert.equal(graph.nodes.get(action.target.id), action.target)
        if (!action) assert.ok(graph.failure(word).message)
        // A cloned branch has no derived cache. Both must resolve identically.
        const clone = Object.setPrototypeOf(structuredClone(graph), Graph.prototype)
        assert.deepEqual(clone.resolve(word), graph.resolve(word))
        for (const ids of graph.index.values()) for (const id of ids) assert.ok(graph.nodes.has(id))
        commands.push(word)
      }
      const opts = {
        wave,
        variant: int(3),
        seed: state,
        hz: pick([30, 60, 90, 120]),
        wpm: 30 + int(140),
        seconds: 24,
        trace: true,
      }
      const run = () => sim.run(commands, opts)
      const trial = run()
      assert.deepEqual(trial, run())
      assert.ok(trial.life >= 0 && trial.life <= 5)
      assert.ok(trial.foes.every((f) => Number.isFinite(f.hp) && Number.isFinite(f.x)))
      for (const e of trial.events) {
        assert.ok(e.sparks >= 0 && e.sparks <= 2)
        assert.ok(e.mana >= 0 && e.mana <= 2)
      }
    } catch (error) {
      console.error({ seed, round: i, wave, commands })
      throw error
    }
  }
  return { seed, inputs, replays: rounds * 2 }
}
if (require.main === module) console.log(fuzz(...process.argv.slice(2).map(Number)))
module.exports = { fuzz }
