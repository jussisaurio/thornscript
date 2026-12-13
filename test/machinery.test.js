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
test('a pressure leak teaches grounding without consuming the valve or awarding credit', () => {
  const early = run('choir', ['slam piston'], 1)
  assert.equal(early.foes[0].wet, false)
  const vent = run('choir', ['slam piston'], 2)
  assert.equal(vent.foes[0].wet, true)
  assert.equal(vent.damage, 0)
  const press = run('choir', ['slam piston'], 5)
  assert.equal(press.damage, 4)
  assert.equal(press.kills, 1)
  assert.ok(!press.combos.includes('Forced landing'))
  const manual = run('choir', ['open valve', 'drop press'], 6)
  assert.equal(manual.damage, 4)
  assert.ok(manual.combos.includes('Forced landing'))
  const dry = run('crown', ['slam piston'], 4)
  assert.equal(dry.foes.find((f) => f.role === 'drone').hp, 6)
})
test('the press cracks the king’s ward when the line is bunched up', () => {
  const r = run('crown', ['vent steam', 'reverse belt', 'drop press'], 9)
  assert.ok(r.combos.includes('Mass production'))
  assert.equal(r.foes.find((f) => f.role === 'king').guard, false)
  assert.equal(r.damage, 8)
})

test('only the forest supplies weather and fire can ride the Vale tailwind', () => {
  for (const stage of sim.stages.filter((s) => s.world === 2)) {
    const r = run(stage.id, ['rain', 'summon rain', 'volt'], 6)
    assert.equal(r.rain, false)
    assert.equal(r.casts, 0, stage.id)
  }
  assert.ok(run('vale', ['steal fire', 'burn enemy'], 6).combos.includes('Fire weather'))
  assert.equal(run('vale', ['rain'], 2).rain, true)
})
test('the crane drops a drone into the same press stroke as a boxer', () => {
  const r = run('sorting', ['activate magnet', 'drop press'], 8)
  assert.ok(r.combos.includes('Scrap heap'))
  assert.ok(r.combos.includes('Mass production'))
  assert.equal(r.damage, 12)
  assert.equal(r.casts, 2)
})
test('an extractor sends a live orb back and spends its switch', () => {
  const r = run('draft', ['reverse fan'], 5)
  assert.ok(r.combos.includes('Blowback'))
  assert.equal(r.damage, 4)
  assert.equal(r.casts, 1)
})
test('a leak powers the first discharge and leaves the valve usable', () => {
  const r = run('relay', ['charge coil', 'vent steam'], 6)
  assert.equal(r.damage, 5)
  assert.equal(r.casts, 2)
  assert.ok(r.combos.includes('Live wire'))
  assert.equal(run('crown', ['charge coil'], 4).damage, 1)
})
