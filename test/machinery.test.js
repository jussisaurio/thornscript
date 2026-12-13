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

test('sealing the escape valve doubles a press stroke and spends the steam', () => {
  const normal = run('pressure', ['slam press'], 5)
  assert.equal(normal.damage, 8)
  const sealed = run('pressure', ['shut valve', 'vent steam', 'drop press'], 9)
  assert.equal(sealed.events[1].accepted, false)
  assert.ok(sealed.combos.includes('Water hammer'))
  assert.ok(sealed.win)
  assert.equal(run('pressure', ['vent steam', 'close valve'], 5).events[1].accepted, false)
})
test('one fuse supports two paths and the press waits for a grounded machine', () => {
  const fan = run('split', ['route power to fan', 'slam piston'], 8)
  assert.equal(fan.casts, 1)
  assert.ok(fan.combos.includes('Blowback'))
  const press = run('split', ['route power to piston', 'reverse fan', 'throw big scrap', 'zap'], 19)
  assert.equal(press.events[1].accepted, false)
  assert.ok(press.win)
})
test('the first wreck can be carried and welded into one ward', () => {
  assert.equal(run('yard', ['weld scrap'], 3).casts, 0)
  const r = run('yard', ['zap', 'take scrap', 'weld scrap'], 6)
  assert.ok(r.protected)
  assert.equal(r.scrap, 0)
  assert.equal(r.held, undefined)
  assert.ok(r.combos.includes('Spot weld'))
})
test('one hijacked machine changes sides and fires three two-point shots', () => {
  const r = run('pirate', ['reprogram robot'], 17)
  assert.equal(r.casts, 1)
  assert.equal(r.foes.length, 1)
  assert.equal(r.foes[0].hp, 3)
  assert.ok(r.combos.includes('Pirate radio'))
})
test('clearing the floor cannot clear a live printer and spawning stays bounded', () => {
  const empty = run('assembly', ['throw scrap'], 6)
  assert.equal(empty.foes.length, 0)
  assert.equal(empty.win, false)
  assert.equal(empty.printing, true)
  const active = run('assembly', ['zap'], 24)
  assert.ok(active.produced >= 2)
  assert.equal(active.win, false)
  assert.equal(active.kills, 1)
  assert.ok(active.foes.length <= 3)
  for (const action of [
    'kill assembly line',
    'sabotage printer',
    'shoot at assembly',
    'shut down factory',
  ]) {
    const blocked = run('assembly', [action], 6)
    assert.equal(blocked.shielded, true)
    assert.equal(blocked.casts, 0)
    const r = run('assembly', ['throw scrap', 'cut cable', action], 8)
    assert.equal(r.win, true, action)
    assert.equal(r.printing, false)
  }
  assert.equal(run('assembly', ['break assembly'], 4).win, false)
  const severed = run('assembly', ['yeet rock at the assembly line'], 7)
  assert.equal(severed.shielded, false)
  assert.equal(severed.printing, true)
  const thrown = run('assembly', ['yeet scrap at printer', 'break printer', 'zap', 'zap'], 11)
  assert.ok(thrown.win)
  const late = run(
    'assembly',
    ['yeet rock at the assembly line', 'break printer', 'zap', 'zap'],
    11
  )
  assert.equal(late.printing, false)
  assert.equal(late.produced, 1)
  assert.equal(late.win, false)
  assert.ok(thrown.combos.includes('End of the line'))
})
test('a loaded crane wrecks the hatch before the next drone arrives', () => {
  const r = run('dock', ['lift crane'], 7)
  assert.ok(r.combos.includes('Special delivery'))
  assert.equal(r.printing, false)
  assert.equal(r.kills, 1)
  assert.equal(r.win, false)
})
test('the elevator swaps controls without dropping cargo or clearing mid-ascent', () => {
  const route = [
    'reverse fan',
    'take battery',
    'slam piston',
    'throw scrap',
    'activate magnet',
    'zap',
    'zap',
  ]
  const first = run('freight', route, 4)
  assert.equal(first.win, false)
  const top = run('freight', route, 18)
  assert.equal(top.floor, 2)
  assert.equal(top.held, 'battery')
  assert.ok(top.combos.includes('Blown fuse'))
  assert.equal(top.win, true)
})
test('the spectator finishes the new run of rooms including the production objectives', () => {
  const player = require('../src/players').profiles[3]
  for (const id of [
    'pressure',
    'split',
    'yard',
    'pirate',
    'assembly',
    'dock',
    'freight',
    'overtime',
  ]) {
    const wave = sim.stages.findIndex((s) => s.id === id) + 1
    assert.ok(sim.run([], { wave, player, seconds: 90 }).win, id)
  }
})

test('the King has independent armor systems and no Elder heart shortcut', () => {
  const trial = run(
    'crown',
    ['break shield', 'zap heart', 'zap core', 'jam rotor', 'zap dynamo'],
    11
  )
  const king = trial.foes.find((f) => f.role === 'king')
  assert.equal(king.rotor, false)
  assert.equal(king.dynamo, true)
  assert.equal(trial.casts, 2)
  assert.ok(!trial.combos.includes('Heartbreaker'))
  const backup = run('crown', ['shatter shield', 'jam rotor', 'open coolant', 'zap dynamo'], 11)
  assert.ok(backup.combos.includes('Blackout'))
  assert.ok(backup.combos.includes('Stripped gears'))
  assert.equal(backup.scrap, 2)
})
test('plant controls can destroy both systems without naming a body part', () => {
  const r = run('crown', ['vent steam', 'reverse belt', 'drop press', 'charge coil'], 10)
  const king = r.foes.find((f) => f.role === 'king')
  assert.equal(king.rotor, false)
  assert.equal(king.dynamo, false)
  assert.equal(r.scrap, 2)
})
test('a live dynamo can also be shorted with a wet battery discharge', () => {
  const dry = run('crown', ['charge coil', 'take battery', 'overload'], 8)
  assert.equal(dry.foes.find((f) => f.role === 'king').dynamo, true)
  const wet = run('crown', ['take battery', 'vent steam', 'overload'], 8)
  assert.equal(wet.foes.find((f) => f.role === 'king').dynamo, false)
})
test('brute force cannot spend the two protected armor segments', () => {
  const r = sim.run(
    [
      'break shield',
      'oil',
      'burn enemy',
      'throw big stone',
      'zap at king',
      'push',
      'shoot at king',
    ],
    { wave: sim.waveCount, seconds: 80, trace: true, wpm: 140 }
  )
  assert.equal(r.win, false)
  assert.equal(r.foes.find((f) => f.role === 'king').hp, 16)
})
