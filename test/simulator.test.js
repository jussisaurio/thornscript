const test = require('node:test')
const assert = require('node:assert/strict')
const sim = require('../scripts/simulator').createSimulator()

test('direct fire spends the source once across synonyms', () => {
  const result = sim.run(['fire enemy', 'burn imp', 'ignite foe'], { seconds: 12 })
  assert.equal(result.casts, 1)
  assert.equal(result.kills, 1)
  assert.equal(result.win, false)
  assert.ok(result.misses > 0)
})

test('oil still supports a fire combination', () => {
  const result = sim.run(['oil', 'fire enemy'], { seconds: 5 })
  assert.equal(result.kills, 2)
})

test('simulation is repeatable and discovers vocabulary from the scene', () => {
  const phrases = sim.candidates()
  for (const key of ['burn enemy', 'shatter shield', 'volt', 'blast barrel'])
    assert.ok(phrases.includes(key))
  const run = () =>
    sim.run(['volt', 'shatter shield'], { wave: 3, variant: 2, seed: 42, trace: true })
  const first = run()
  sim.run(['push'])
  assert.deepEqual(run(), first)
})

test('render every step from wave clear to the next encounter', () => {
  for (const wave of [1, 2])
    for (const x of [490, 1190])
      for (const hz of [30, 60, 120]) {
        const result = sim.checkTransition(wave, x, hz)
        assert.equal(result.depart < 0, x === 490)
        assert.equal(result.phase, 'playing')
        assert.equal(result.wave, wave + 1)
      }
})

test('aiming a stone can spend it on a distant ward instead of the front imp', () => {
  const shoot = (text, wpm = 60) => sim.run([text], { seconds: 9, trace: true, wpm })
  const quick = shoot('throw rock')
  const near = shoot('throw rock at closest enemy')
  assert.equal(quick.kills, 1)
  assert.equal(near.kills, 1)
  assert.ok(near.foes.some((f) => f.guard))
  // A third foe enters during the long command at normal typing speed.
  const far = 'lob the boulder at the farthest enemy'
  assert.equal(shoot(far).damage, 2)
  for (const hit of [shoot('throw rock at shield'), shoot(far, 180)]) {
    assert.equal(hit.casts, 1)
    assert.equal(hit.damage, 0)
    assert.ok(!hit.foes.some((f) => f.guard))
  }
  assert.equal(shoot('throw big stone at shield').damage, 4)
  assert.equal(shoot('shatter shield').damage, 0)
})

test('no target costs no stone and the next throw still works', () => {
  const result = sim.run(['throw rock at caster', 'throw stone'], {
    seconds: 4,
    wpm: 120,
    trace: true,
  })
  assert.equal(result.misses, 1)
  assert.equal(result.casts, 1)
  assert.equal(result.kills, 1)
})

test('storms discharge once and the old lightning loops cannot clear the opener', () => {
  assert.equal(sim.run(['volt']).casts, 0)
  assert.equal(sim.run(['volt', 'shatter shield']).win, false)
  const result = sim.run(['volt'], { wave: 2, seconds: 5, trace: true })
  assert.equal(result.casts, 1)
  assert.equal(result.rain, false)
  assert.ok(result.foes.some((f) => f.guard))
})

test('freeze makes an enemy shatterable for a limited time', () => {
  const warm = sim.run(['shatter enemy'])
  assert.equal(warm.casts, 0)
  const frozen = sim.run(['rain', 'freeze enemy', 'shatter enemy'], { seconds: 7.6, trace: true })
  assert.equal(frozen.casts, 3)
  assert.ok(frozen.kills > 0)
})

test('shards from a grown stone do not wipe distant reinforcements', () => {
  const result = sim.run(['grow rock', 'shatter stone'], { seconds: 7 })
  assert.ok(result.kills > 0)
  assert.equal(result.win, false)
})

test('all eleven encounters have a winning route at 60 WPM', () => {
  const routes = [
    ['grow stone', 'reverse', 'shatter stone', 'fire enemy'],
    ['reflect', 'oil', 'burn enemy', 'shatter shield', 'throw stone'],
    ['steal fire', 'burn enemy', 'rain', 'volt', 'throw stone'],
    ['harvest spores', 'grow seeds', 'burn vines'],
    ['break shell', 'spark crystal', 'blast crystal', 'steal fire', 'burn enemy'],
    ['steal fire', 'harvest spores', 'grow seeds', 'burn vines', 'rain', 'volt'],
    ['break shell', 'reflect', 'charge crystal', 'blast crystal', 'oil', 'fire enemy'],
    ['take berry', 'feed mole', 'throw big stone', 'reverse'],
    ['take berry', 'feed mole', 'take bell', 'ring bell', 'reflect'],
    ['take bell', 'ring bell', 'take flute', 'play flute', 'throw big stone'],
    [
      'steal fire',
      'reflect',
      'zap heart',
      'break shell',
      'charge crystal',
      'blast crystal',
      'take bell',
      'ring bell',
      'zap heart',
      'take bell',
      'ring bell',
      'zap heart',
    ],
  ]
  assert.equal(routes.length, sim.waveCount)
  routes.forEach((route, i) => {
    const result = sim.run(route, { wave: i + 1, wpm: 60, trace: true })
    assert.ok(result.win, 'wave ' + (i + 1))
    if (i === 7) assert.ok(result.combos.includes('Tunnel friend'))
    if (i === 8) assert.ok(result.combos.includes('Homeward call'))
    if (i === 9) assert.ok(result.combos.includes('Duet'))
    if (i === 10) assert.ok(result.combos.includes('Broken cadence'))
    if (i === 2) assert.ok(result.combos.includes('Borrowed flame'))
    if (i === 3) assert.ok(result.combos.includes('Brushfire'))
    if (i === sim.waveCount - 1) assert.ok(result.combos.includes('Heartbreaker'))
    if (i === 4) assert.ok(result.combos.includes('Prism storm'))
  })
})

test('enemy materials can be spent defensively or offensively', () => {
  const armor = sim.run(['break shell', 'grow crystal'], { wave: 5, seconds: 8, trace: true })
  assert.equal(armor.casts, 2)
  assert.ok(armor.combos.includes('Glass armor'))
  const roots = sim.run(['harvest spores', 'grow seeds', 'freeze vines', 'shatter enemy'], {
    wave: 6,
    seconds: 12,
    trace: true,
  })
  assert.ok(roots.combos.includes('Winter garden'))
  assert.ok(!roots.combos.includes('Deep frost'))
  assert.ok(roots.kills > 0)
  assert.equal(sim.run(['reflect'], { wave: 4 }).win, false)
})

test('one storm per clearing even after expiry or natural rain', () => {
  const spam = sim.run(['rain', 'volt'], { seconds: 8 })
  assert.equal(spam.casts, 2)
  assert.equal(spam.spent, 1)
  assert.equal(sim.run(['volt', 'rain'], { variant: 1, seconds: 7 }).casts, 1)
  const expired = sim.run(['rain'], { seconds: 11, trace: true })
  assert.equal(expired.rain, false)
  assert.equal(expired.casts, 1)
  assert.equal(sim.run(['rain'], { wave: 3, seconds: 2 }).casts, 1)
})

test('discover zero-damage setups and preserve different typing times', () => {
  const { search } = require('../scripts/search')
  const probe = () => search(sim, { wave: 1, depth: 2, width: 3 })
  const first = probe()
  assert.deepEqual(probe(), first)
  assert.ok(first.merged > 0)
  for (const name of ['rain', 'summon rain'])
    assert.ok(first.setups.some(([a, b]) => a === name && b === 'volt'))
})

test('reacting to a ward costs typing time and preserves the loop', () => {
  const result = sim.run(['rain', 'volt'], { guard: true, trace: true })
  assert.ok(result.events.some((e) => e.text === 'break shield' && e.accepted))
  assert.equal(
    result.keys,
    result.events.reduce((sum, e) => sum + e.text.length + 1, 0)
  )
  assert.equal(
    result.events
      .filter((e) => e.text !== 'break shield')
      .slice(0, 2)
      .map((e) => e.text)
      .join(','),
    'rain,volt'
  )
})

test('the Elder hides its weak point again after the first movement', () => {
  const route = ['break shield', 'zap heart', 'reflect', 'zap core']
  const result = sim.run(route, { wave: sim.waveCount, seconds: 8.2, trace: true })
  assert.ok(result.combos.includes('Heartbreaker'))
  const elder = result.foes.find((f) => f.role === 'elder')
  assert.equal(elder.hp, 36)
  assert.equal(elder.guard, true)
  assert.equal(result.events.at(-1).text, 'zap core')
  assert.equal(result.events.at(-1).accepted, false)
})

test('the opening runs into live combat and accepts an early spell once', () => {
  const idle = sim.checkIntro()
  assert.equal(idle.phase, 'playing')
  assert.equal(idle.casts, 0)
  assert.ok(idle.front < 1040)
  const cast = sim.checkIntro('throw rock')
  assert.equal(cast.early, 0)
  assert.equal(cast.casts, 1)
  assert.equal(cast.kills, 1)
})

test('heavy hits juggle the same victim until the fourth contact, even without audio', () => {
  for (const hz of [30, 60, 120]) {
    const { contacts, phase, kills } = sim.checkStrikes(hz)
    assert.equal(contacts.length, 4)
    for (let i = 0; i < 3; i++) {
      const a = contacts[i],
        b = contacts[i + 1]
      assert.equal(a.kills, 0)
      assert.equal(a.phase, 'playing')
      assert.ok(a.hp > b.hp && a.y > b.y)
      assert.ok(Math.abs(b.time - a.time - 0.125) <= 1 / hz + 0.002)
    }
    assert.ok(contacts[1].x > contacts[0].x && contacts[2].x < contacts[1].x)
    assert.equal(contacts[3].hp, 0)
    assert.equal(kills, 1)
    assert.equal(phase, 'walking')
  }
})

test('each groove carries damage through its own final hit', () => {
  const counts = new Set()
  for (let pattern = 0; pattern < sim.patternCount; pattern++)
    for (const hz of [30, 60, 120]) {
      const { contacts, expected, phase, kills } = sim.checkStrikes(hz, pattern)
      assert.equal(contacts.length, expected)
      counts.add(contacts.length)
      for (let i = 1; i < contacts.length; i++) {
        const gap = contacts[i].time - contacts[i - 1].time
        assert.ok(Math.abs(gap - 0.125) <= 1 / hz + 0.002)
        assert.ok(contacts[i - 1].hp > contacts[i].hp)
        assert.equal(contacts[i - 1].kills, 0)
      }
      assert.equal(contacts.at(-1).hp, 0)
      assert.equal(kills, 1)
      assert.equal(phase, 'walking')
    }
  assert.deepEqual([...counts].sort(), [2, 3, 4, 5, 6])
})

test('special crossings finish and carry the selected item', () => {
  for (const [wave, item] of [
    [7, null],
    [8, 'berry'],
    [9, 'bell'],
    [10, 'flute'],
  ]) {
    const result = sim.checkTransition(wave, 490, 60, item && 'take ' + item)
    assert.equal(result.phase, 'playing')
    assert.equal(result.wave, wave + 1)
    if (item) assert.equal(result.held, item)
  }
})

test('the Elder survives short loops and a premature bell', () => {
  for (const loop of [
    ['break shield', 'zap heart'],
    ['rain', 'volt'],
    ['take bell', 'ring bell', 'zap heart'],
  ]) {
    const result = sim.run(loop, { wave: sim.waveCount, trace: true })
    assert.equal(result.win, false)
    assert.ok(!result.combos.includes('Broken cadence'))
  }
})
