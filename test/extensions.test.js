const test = require('node:test')
const assert = require('node:assert/strict')
const { createSimulator } = require('../scripts/simulator')
const { fuzz } = require('../scripts/fuzz')

const content = {
  materials: { amber: { tags: ['portable', 'heavy', 'resonant'], size: 87, sprite: 'stone' } },
  actors: { husk: ['hollow'] },
  controls: {
    resonator: {
      x: 700,
      verb: 'resonate',
      command: 'ring resonator',
      extras: ['sound resonator'],
      description: 'Emit a pulse',
      requires: 'resonant',
      clue: ['The amber hums.', 'The *resonator* hums back.'],
      hit: { damage: 1, element: 'sound', consumeSource: true },
    },
  },
  reactions: [
    { element: 'sound', trait: 'hollow', bonus: 5, combo: ['Echo', 'Sound through a hollow body'] },
  ],
}
const stage = {
  id: 'echochamber',
  world: 2,
  controls: ['resonator'],
  items: [['amber', 420]],
  pack: [[1110, 5, 20, 'husk']],
}
test('one content declaration supplies commands, hints, targeting, combat and search', () => {
  const sim = createSimulator({ content, stage })
  const wave = sim.waveCount
  const root = sim.root(wave, 1, 42)
  const words = ['amber', 'resonator', 'husk']
  const { commands, hints, recognized } = sim.inspect(root, words)
  assert.deepEqual(recognized, words)
  assert.ok(commands.includes('throw amber'))
  assert.ok(commands.includes('ring resonator'))
  assert.ok(hints.includes('The amber hums.'))
  const { children } = sim.expand(root, 90)
  assert.ok(children.some((c) => c.path[0] === 'zap at husk'))
  const hit = children.find((c) => c.path[0] === 'ring resonator')
  assert.ok(hit.win)
  assert.ok(!sim.inspect(hit).commands.includes('throw amber'))
  const spent = sim.inspect(children.find((c) => c.path[0] === 'throw amber'))
  assert.ok(!spent.commands.includes('ring resonator'))
  assert.ok(!spent.hints.includes('The amber hums.'))
  const result = sim.run(['sound resonator'], { wave, seed: 42, trace: true })
  assert.equal(result.casts, 1)
  assert.ok(result.combos.includes('Echo'))
  const plain = createSimulator({ content: { ...content, actors: { husk: [] } }, stage })
  const weak = plain
    .expand(plain.root(wave, 1, 42), 90)
    .children.find((c) => c.path[0] === 'ring resonator')
  assert.equal(weak.damage, 1)
  assert.equal(weak.win, false)
})
test('repeatable parser and simulation fuzz smoke', () => fuzz(404, 10))
