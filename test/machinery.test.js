const test = require('node:test')
const assert = require('node:assert/strict')
const sim = require('../scripts/simulator').createSimulator()
const run = (id, loop, seconds) =>
  sim.run(loop, {
    wave: sim.stages.findIndex((s) => s.id === id) + 1,
    trace: true,
    seconds,
    wpm: 65,
  })

test('reversing the conveyor catches a charging boxer but leaves a flying drone free', () => {
  const r = run('ironworks', ['reverse conveyor belt', 'jam gears'], 6)
  assert.equal(r.events[0].accepted, true)
  assert.equal(r.events[1].accepted, false)
  assert.ok(r.combos.includes('Return to sender'))
  assert.ok(r.foes.find((f) => f.role === 'bot').clamped)
  assert.ok(!r.foes.find((f) => f.role === 'drone').clamped)
  assert.equal(r.damage, 0)
})
test('locking a cog consumes the same drive as reversing', () => {
  const r = run('ironworks', ['lock cog', 'reverse belt'], 4.5)
  assert.equal(r.casts, 1)
  assert.equal(r.events[0].accepted, true)
  assert.equal(r.events[1].accepted, false)
  assert.equal(run('gate', ['lock cog', 'vent steam', 'drop press'], 8).casts, 0)
})
test('steam puts a drone into reach of the press', () => {
  const dry = run('choir', ['slam piston'], 3.8)
  const wet = run('choir', ['open valve', 'drop press'], 6)
  assert.equal(dry.foes.find((f) => f.role === 'drone').hp, 6)
  assert.equal(wet.foes.find((f) => f.role === 'drone').hp, 2)
  assert.ok(wet.combos.includes('Forced landing'))
})
test('the press cracks the king’s ward when the line is bunched up', () => {
  const r = run('crown', ['vent steam', 'reverse belt', 'drop press'], 9)
  assert.ok(r.combos.includes('Mass production'))
  assert.equal(r.foes.find((f) => f.role === 'king').guard, false)
  assert.equal(r.damage, 8)
})
