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
  const result = sim.run(['oil', 'fire enemy'], { wave: 3, seconds: 5, trace: true })
  assert.ok(result.combos.includes('Three for one'))
  assert.equal(result.kills, 3)
})

test('simulation is repeatable and discovers vocabulary from the scene', () => {
  const phrases = sim.candidates()
  for (const key of ['burn enemy', 'shatter shield', 'volt', 'blast barrel'])
    assert.ok(phrases.includes(key))
  const run = () =>
    sim.run(['volt', 'shatter shield'], { wave: 7, variant: 2, seed: 42, trace: true })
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
  const shoot = (text, wpm = 60) => sim.run([text], { wave: 5, seconds: 9, trace: true, wpm })
  const quick = shoot('throw rock')
  const near = shoot('throw rock at closest enemy')
  assert.equal(quick.kills, 1)
  assert.equal(near.kills, 1)
  assert.ok(near.foes.some((f) => f.guard))
  // The third foe now waits offstage even through the long form.
  const far = 'lob the boulder at the farthest enemy'
  assert.equal(shoot(far).damage, 0)
  assert.ok(!shoot(far).foes.some((f) => f.guard))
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
  const result = sim.run(['volt'], { wave: 6, seconds: 5, trace: true })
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

test('all campaign encounters have a winning route at 60 WPM', () => {
  const routes = [
    ['throw rock', 'fire enemy'],
    ['throw big stone', 'throw big stone'],
    ['oil', 'fire enemy'],
    ['reflect'],
    ['reverse', 'reverse', 'fire enemy', 'throw big stone', 'throw barrel', 'spark'],
    ['reflect', 'oil', 'burn enemy', 'throw big stone', 'zap', 'zap'],
    ['steal fire', 'burn enemy', 'rain', 'volt', 'throw stone'],
    ['harvest spores', 'grow seeds', 'burn vines', 'throw big stone', 'reflect'],
    [
      'break shell',
      'spark crystal',
      'blast crystal',
      'throw big stone',
      'steal fire',
      'burn enemy',
      'zap',
      'zap',
    ],
    ['steal fire', 'harvest spores', 'grow seeds', 'burn vines', 'rain', 'volt'],
    ['break shell', 'reflect', 'charge crystal', 'blast crystal', 'oil', 'fire enemy'],
    ['take berry', 'feed mole', 'throw big stone', 'rain', 'volt', 'zap', 'zap'],
    ['take berry', 'feed mole', 'take bell', 'ring bell', 'reflect', 'spark'],
    [
      'take flute',
      'play flute',
      'take bell',
      'ring bell',
      'throw big stone',
      'fire enemy',
      'zap',
      'zap',
    ],
    [
      'break shield',
      'zap heart',
      'zap heart',
      'take bell',
      'ring bell',
      'zap heart',
      'take bell',
      'ring bell',
      'zap heart',
      'steal fire',
      'break shell',
      'charge crystal',
      'blast crystal',
      'harvest spores',
      'grow seeds',
      'burn vines',
      'reflect',
      'zap',
    ],
    [
      'reverse belt',
      'throw big scrap',
      'take battery',
      'overload',
      'zap',
      'zap',
      'reflect',
      'throw scrap',
    ],
    [
      'slam piston',
      'zap',
      'throw scrap',
      'throw scrap',
      'burn barrel',
      'blast barrel',
      'vent steam',
      'burn enemy',
      'zap',
      'zap',
      'reflect',
    ],
    ['activate magnet', 'shoot', 'throw scrap', 'zap', 'zap', 'throw barrel'],
    ['reverse fan', 'throw big scrap', 'burn enemy', 'zap', 'reflect'],
    ['charge coil', 'take battery', 'vent steam', 'overload', 'throw big scrap', 'zap'],
    ['activate magnet', 'drop press', 'throw big scrap', 'burn enemy', 'reverse fan', 'zap'],
    ['close valve', 'slam piston'],
    ['reverse fan', 'throw big scrap', 'burn drum', 'blast drum', 'zap'],
    ['shoot', 'throw big scrap', 'zap', 'throw big scrap', 'shoot', 'throw big scrap', 'zap'],
    ['hack bot', 'throw big scrap', 'shoot', 'reflect', 'zap'],
    ['cut cable', 'break assembly', 'throw scrap', 'zap'],
    ['activate magnet', 'throw big scrap', 'shoot', 'reflect', 'zap'],
    ['reverse fan', 'take battery', 'slam piston', 'throw scrap', 'activate magnet', 'zap', 'zap'],
    [
      'cut cable',
      'break assembly',
      'hack bot',
      'close valve',
      'slam piston',
      'throw big scrap',
      'shoot',
      'throw scrap',
      'zap',
    ],
    [
      'vent steam',
      'reverse belt',
      'drop press',
      'charge coil',
      'burn barrel',
      'push',
      'zap',
      'shoot',
      'fire enemy',
      'push',
      'throw big scrap',
      'zap',
      'throw scrap',
    ],
  ]
  assert.equal(routes.length, sim.waveCount)
  routes.forEach((route, i) => {
    const result = sim.run(route, { wave: i + 1, wpm: 60, trace: true })
    assert.ok(result.win, 'wave ' + (i + 1))
    if (i === 11) assert.ok(result.combos.includes('Tunnel friend'))
    if (i === 12) assert.ok(result.combos.includes('Homeward call'))
    if (i === 13) assert.ok(result.combos.includes('Duet'))
    if (i === 14) assert.ok(result.combos.includes('Broken cadence'))
    if (i === 6) assert.ok(result.combos.includes('Borrowed flame'))
    if (i === 7) assert.ok(result.combos.includes('Brushfire'))
    if (i === 14) assert.ok(result.combos.includes('Heartbreaker'))
    if (i === 8) assert.ok(result.combos.includes('Prism storm'))
  })
})

test('enemy materials can be spent defensively or offensively', () => {
  const armor = sim.run(['break shell', 'grow crystal'], { wave: 9, seconds: 8, trace: true })
  assert.equal(armor.casts, 2)
  assert.ok(armor.combos.includes('Glass armor'))
  const roots = sim.run(['harvest spores', 'grow seeds', 'freeze vines', 'shatter enemy'], {
    wave: 10,
    seconds: 12,
    trace: true,
  })
  assert.ok(roots.combos.includes('Winter garden'))
  assert.ok(!roots.combos.includes('Deep frost'))
  assert.ok(roots.kills > 0)
  assert.equal(sim.run(['reflect'], { wave: 8 }).win, false)
})

test('one storm per clearing even after expiry or natural rain', () => {
  const spam = sim.run(['rain', 'volt'], { seconds: 8 })
  assert.equal(spam.casts, 2)
  assert.equal(spam.spent, 1)
  assert.equal(sim.run(['volt', 'rain'], { wave: 6, variant: 1, seconds: 7 }).casts, 1)
  const expired = sim.run(['rain'], { seconds: 11, trace: true })
  assert.equal(expired.rain, false)
  assert.equal(expired.casts, 1)
  assert.equal(sim.run(['rain'], { wave: 7, seconds: 2 }).casts, 1)
})

test('discover zero-damage setups and preserve different typing times', () => {
  const { search } = require('../scripts/search')
  const probe = () => search(sim, { wave: 5, depth: 2, width: 3 })
  const first = probe()
  assert.deepEqual(probe(), first)
  assert.ok(first.merged > 0)
  for (const name of ['rain', 'summon rain'])
    assert.ok(first.setups.some(([a, b]) => a === name && b === 'volt'))
})

test('reacting to a ward costs typing time and preserves the loop', () => {
  const result = sim.run(['rain', 'volt'], { wave: 5, guard: true, trace: true })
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
  const route = ['break shield', 'zap heart', 'zap heart', 'zap core']
  const result = sim.run(route, { wave: 15, seconds: 9, trace: true })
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
      assert.ok(Math.abs(b.beat - a.beat - 0.25) <= 2.2 / hz + 0.002)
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
        const gap = contacts[i].beat - contacts[i - 1].beat
        assert.ok(Math.abs(gap - 0.25) <= 2.2 / hz + 0.002)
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
    [11, null],
    [12, 'berry'],
    [13, 'bell'],
    [14, 'flute'],
    [15, 'bell'],
    [16, 'battery'],
    [17, 'scrap'],
    [18, 'scrap'],
    [19, 'scrap'],
    [20, 'battery'],
    [21, 'scrap'],
    [sim.waveCount - 1, 'scrap'],
  ]) {
    const result = sim.checkTransition(wave, 490, 60, item && 'take ' + item)
    assert.equal(result.phase, 'playing')
    assert.equal(result.wave, wave + 1)
    assert.equal(
      result.music,
      wave === sim.waveCount - 1 ? 'chalk-six' : wave >= 15 ? 'midnight-ember-falls' : 'aether'
    )
    if (item) assert.equal(result.held, item)
  }
})

test('the Elder survives short loops and a premature bell', () => {
  for (const loop of [
    ['break shield', 'zap heart'],
    ['rain', 'volt'],
    ['take bell', 'ring bell', 'zap heart'],
  ]) {
    const result = sim.run(loop, { wave: 15, trace: true })
    assert.equal(result.win, false)
    assert.ok(!result.combos.includes('Broken cadence'))
  }
})

test('pushing a charge buys time without free damage, streaks or a permanent lock', () => {
  const spam = sim.run(['push'], { seconds: 90, trace: true })
  assert.equal(spam.damage, 0)
  assert.equal(spam.life, 0)
  assert.ok(spam.events.every((e) => e.streak === 0))
  const fuel = sim.run(['burn barrel', 'push'], { seconds: 5, trace: true })
  assert.ok(fuel.combos.includes('Wildfire'))
  assert.ok(fuel.damage > 0)
})

test('reflection singles out the caster, respects wards and needs a collision for rush damage', () => {
  const orb = sim.run(['reflect'], { wave: 6, seconds: 23, trace: true })
  assert.equal(orb.damage, 3)
  assert.ok(!orb.foes.some((f) => f.role === 'hex'))
  assert.equal(orb.remainingWards, 1)
  assert.equal(sim.run(['reflect'], { wave: 15, seconds: 6 }).damage, 0)
  const collision = sim.run(['reflect'], { wave: 5, seconds: 6 })
  assert.equal(collision.damage, 4)
  assert.equal(collision.remainingWards, 0)
  for (const wave of [5, 12]) assert.equal(sim.run(['reflect'], { wave, seconds: 110 }).life, 0)
})

test('the audit flags long stalls and local exploits even with a failed first layout', () => {
  const { audit } = require('../scripts/audit')
  const fake = {
    candidates: () => ['stall', 'easy', 'lose'],
    renewable: () => [],
    run: ([word], { wave, variant, seconds }) => {
      const win = word === 'easy' && wave === 2 && variant > 0
      return { win, life: win || word === 'stall' ? 5 : 0, casts: 1, seconds, low: 5 }
    },
  }
  const { findings } = audit(fake, { waves: [1, 2] })
  assert.equal(findings.length, 3)
  assert.equal(findings[0].stalls, 9)
  assert.equal(findings[0].samples[0].seconds, 90)
  assert.equal(findings[2].wins, 6)
  assert.equal(findings[2].wave, 2)
})

test('a battery can shield the player or short out a wet machine', () => {
  const run = (commands) => sim.run(commands, { wave: sim.waveCount, trace: true, seconds: 8 })
  const drain = run(['take battery', 'drain battery'])
  assert.ok(drain.combos.includes('Backup power'))
  assert.equal(drain.held, undefined)
  const dry = run(['take battery', 'overload'])
  const wet = run(['vent steam', 'take battery', 'overload'])
  assert.ok(wet.combos.includes('Short circuit'))
  assert.ok(wet.damage > dry.damage)
  assert.equal(wet.held, undefined)
})

test('Blue Gate isolates the shield before an unshielded Old Timber walks in', () => {
  const check = (seconds) =>
    sim.run(['throw big stone'], { wave: 2, trace: true, seconds, wpm: 60 })
  const start = check(2)
  assert.equal(start.foes.length, 1)
  assert.equal(start.foes[0].role, 'guard')
  assert.equal(start.foes[0].guard, true)
  const handoff = check(4.7)
  assert.equal(handoff.win, false)
  assert.equal(handoff.kills, 1)
  assert.equal(handoff.foes.length, 1)
  assert.equal(handoff.foes[0].role, 'oak')
  assert.equal(handoff.foes[0].guard, false)
  assert.equal(handoff.damage, 2)
  assert.equal(handoff.foes[0].hp, 3)
  assert.equal(check(9).win, true)
})

test('basic shots share fatigue across aliases, aimed shots and typo repairs', () => {
  const r = sim.run(['zap', 'spark', 'shoot', 'zap at closest enemy', 'sparkk'], {
    wave: 2,
    trace: true,
    seconds: 4,
    wpm: 180,
  })
  assert.equal(r.casts, 2)
  assert.equal(r.events[4].mana, 1)
  assert.equal(r.events[4].streak, 2)
  const shots = sim
    .run(['zap'], { wave: 2, trace: true, seconds: 14, wpm: 120 })
    .events.filter((e) => e.accepted)
  assert.equal(shots.length, 4)
  assert.ok(shots[2].at - shots[0].at >= 6)
  assert.ok(shots[3].at - shots[0].at >= 12)
})
test('fatigue leaves emergency interception and crystal charging available', () => {
  const orb = sim.run(['zap', 'zap', 'shoot orb'], { wave: 4, wpm: 120, trace: true, seconds: 2 })
  assert.equal(orb.casts, 3)
  assert.ok(orb.events[2].sparks < 1)
  const crystal = sim.run(['zap', 'zap', 'break shell', 'charge crystal'], {
    wave: 9,
    wpm: 180,
    trace: true,
    seconds: 3,
  })
  assert.equal(crystal.casts, 4)
  assert.ok(crystal.events[3].sparks < 1)
})
test('shield breaking and rapid zaps cannot carry the campaign', () => {
  for (const wpm of [60, 120])
    for (let wave = 5; wave <= sim.waveCount; wave++) {
      const r = sim.run(['zap'], { wave, wpm, guard: true, seconds: 90 })
      assert.equal(r.win, false, 'wave ' + wave + ' at ' + wpm)
    }
})

test('rain damps direct fire without spreading it, but oil still ignites and wet ash sticks', () => {
  const run = (route, seconds) => sim.run(route, { wave: 3, wpm: 90, seconds, trace: true })
  assert.equal(run(['burn enemy'], 2.4).damage, 2)
  const wet = run(['rain', 'burn enemy'], 3.3)
  assert.equal(wet.damage, 1)
  assert.equal(wet.foes.length, 3)
  const oil = run(['rain', 'oil', 'burn enemy'], 4)
  assert.ok(oil.combos.includes('Ignition'))
  assert.equal(oil.kills, 3)
  const ash = run(['rain', 'burn enemy', 'scatter ash'], 5)
  assert.ok(ash.combos.includes('Sludge'))
  assert.ok(ash.foes.every((f) => f.clamped))
})
test('rain feeds living vines in either casting order', () => {
  const grow = ['harvest spores', 'grow seeds']
  const run = (route) => sim.run(route, { wave: 8, wpm: 90, seconds: 5, trace: true })
  const dry = run(grow).foes[0].rootSeconds
  for (const route of [
    ['rain', ...grow],
    [...grow, 'rain'],
  ]) {
    const wet = run(route)
    assert.ok(wet.combos.includes('Overgrowth'))
    assert.ok(wet.foes[0].rootSeconds >= dry + 2.99)
  }
})

test('oil only splashes the selected cluster and spends one barrel', () => {
  const pour = (cmd) => sim.run([cmd], { wave: 5, trace: true, seconds: 4 })
  const front = pour('oil')
  assert.equal(front.casts, 1)
  assert.deepEqual(
    Array.from(front.foes, (f) => f.oiled),
    [true, false, false]
  )
  assert.deepEqual(
    Array.from(pour('oil at shield').foes, (f) => f.oiled),
    [false, true, false]
  )
  const attack = sim.run(['oil', 'burn enemy'], { wave: 5, seconds: 4, trace: true })
  assert.equal(attack.kills, 1)
  assert.ok(attack.foes.some((f) => f.guard))
})

test('a lit cask detonates locally after six beats, even without a second command', () => {
  const burn = (wave, seconds) =>
    sim.run(['ignite barrel'], { wave, wpm: 60, trace: true, seconds })
  assert.equal(burn(3, 4).damage, 0)
  const r = burn(3, 7)
  assert.equal(r.casts, 1)
  assert.equal(r.kills, 3)
  assert.ok(r.combos.includes('Three for one'))
  const missed = burn(17, 7)
  assert.equal(missed.casts, 1)
  assert.equal(missed.damage, 0)
})

test('priority rules wait for threats and do not invent unlisted attacks', () => {
  const r = sim.run([], { wave: 4, priority: ['reflect'], trace: true })
  assert.ok(r.win)
  assert.equal(r.events.length, 1)
  assert.equal(r.events[0].rule, 'reflect')
  assert.ok(r.events[0].at > 1.6)
  const idle = sim.run([], { wave: 1, seconds: 5, priority: ['reflect'] })
  assert.equal(idle.keys, 0)
  assert.equal(idle.casts, 0)
})

test('priority rules can feed a mole and reply using the actual timed line', () => {
  const priority = ['feed mole', 'take berry', '@reply', 'zap']
  const play = () => sim.run([], { wave: 12, priority, trace: true })
  const r = play()
  assert.equal(r.events[0].text, 'take berry')
  assert.equal(r.events[1].text, 'feed mole')
  assert.ok(r.events.some((e) => e.rule === '@reply' && e.text !== e.rule && e.accepted))
  assert.deepEqual(r.events, play().events)
})

test('policy search validates discovered rules against multiple speeds and layouts', () => {
  const { findPolicies } = require('../scripts/policies')
  const result = findPolicies(sim, { wave: 4, depth: 1, width: 3 })
  assert.ok(result.screened >= 4)
  assert.ok(result.results.some((r) => r.priority[0] === 'reflect' && r.wins === 9))
})

test('audit sees real ward and lesson metadata from the campaign', () => {
  const { audit } = require('../scripts/audit')
  assert.ok(sim.stages[1].focus)
  const { trials } = audit(
    { ...sim, candidates: () => ['zap'], renewable: () => [] },
    { waves: [2] }
  )
  assert.equal(trials, 2 * 2 * 9)
})
