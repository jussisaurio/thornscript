const test = require('node:test')
const assert = require('node:assert/strict')
const SpellGraph = require('../src/spells')
test('modifier order and aliases bind the same materials', () => {
  const g = new SpellGraph()
  const stone = g.add('stone', 0)
  assert.equal(g.resolve('throw big burning rock'), undefined)
  const fire = g.add('fire', 1)
  for (const s of ['hurl giant flaming rock', 'throw burning big stone', 'fire big stone']) {
    const c = g.resolve(s)
    assert.equal(c.target, stone)
    assert.equal(c.source, fire)
  }
  g.remove(stone)
  assert.equal(g.resolve('throw stone'), undefined)
})
test('new fuel and heat sources change available verbs', () => {
  const g = new SpellGraph()
  const b = g.add('barrel', 0)
  assert.equal(g.resolve('ignite keg'), undefined)
  const wood = g.add('wood', 1, { burning: true })
  assert.equal(g.resolve('ignite keg').source, wood)
  assert.equal(g.resolve('explode log').target, wood)
  g.remove(b)
  assert.equal(g.resolve('ignite keg'), undefined)
  g.add('stone', 2, { big: true })
  assert.ok(g.resolve('shatter boulder'))
})
test('typos are bounded and ambiguous corrections fail closed', () => {
  const g = new SpellGraph()
  g.add('stone', 1)
  for (const s of ['thorw rock', 'throw stne', 'throw stonee', 'throw stine'])
    assert.equal(g.repair(s).phrase, 'throw stone')
  assert.equal(g.repair('throw stxxe'), null)
  g.choices = () =>
    new Map([
      ['a', { phrase: 'throw stone' }],
      ['b', { phrase: 'throw stove' }],
    ])
  assert.equal(g.repair('throw stoe'), null)
})
test('reaction windows track incoming effects and disambiguate targets', () => {
  const g = new SpellGraph()
  assert.equal(g.resolve('reverse'), undefined)
  const f = g.add('rush', 650)
  assert.equal(g.resolve('reverse charge').target, f)
  const orb = g.add('orb', 700)
  assert.equal(g.resolve('reflect').target, orb)
  assert.equal(g.resolve('freeze projectile').target, orb)
  assert.equal(g.resolve('steal magic').target, orb)
  g.remove(orb)
  assert.equal(g.resolve('reverse').target, f)
  assert.equal(g.resolve('absorb'), undefined)
})
test('environment unlocks and retires opportunity spells', () => {
  const g = new SpellGraph()
  const dry = g.add('sun', 0)
  assert.equal(g.resolve('summon storm').verb, 'rain')
  assert.equal(g.resolve('freeze'), undefined)
  g.remove(dry)
  g.add('rain', 0)
  assert.equal(g.resolve('ice').verb, 'freeze')
  assert.equal(g.resolve('stop rain').verb, 'clear')
  const foe = g.add('enemy', 700, { frozen: true })
  assert.equal(g.resolve('shatter ice').target, foe)
  g.remove(foe)
  assert.equal(g.resolve('shatter ice'), undefined)
})
test('natural constructions still require live objects', () => {
  const g = new SpellGraph()
  const b = g.add('barrel', 100)
  assert.equal(g.resolve('set the keg on fire'), undefined)
  g.add('fire', 220)
  assert.equal(g.resolve('set fire to the cask').target, b)
  assert.equal(g.resolve('set the barrel on fire').target, b)
  assert.equal(g.resolve('make the barrel bigger').verb, 'grow')
  assert.equal(g.resolve('coat the pack in oil').target, b)
  const rush = g.add('rush', 530)
  assert.equal(g.resolve('turn the charge around').target, rush)
  g.remove(rush)
  assert.equal(g.resolve('turn the charge around'), undefined)
})
test('reviewed matches respect materials, active heat and action boundaries', () => {
  const g = new SpellGraph()
  const b = g.add('barrel', 100)
  assert.equal(g.resolve('fire barrel'), undefined)
  const flame = g.add('fire', 220)
  for (const s of ['fire barrel', 'heat drum', 'ignite cask']) {
    assert.equal(g.resolve(s).verb, 'burn')
    assert.equal(g.resolve(s).source, flame)
  }
  g.remove(b)
  const lit = g.add('barrel', 100, { burning: true })
  for (const s of ['toss barrel', 'lob vat', 'yeet fire barrel', 'heave the drum']) {
    assert.equal(g.resolve(s).verb, 'throw')
    assert.equal(g.resolve(s).target, lit)
  }
  for (const s of [
    'dunk barrel',
    'freeze barrel',
    'throw whiskey',
    'throw basketball',
    'heave granite',
  ]) {
    assert.equal(g.resolve(s), undefined)
  }
  g.add('stone', 325)
  assert.equal(g.resolve('heave granite').phrase, 'throw stone')
})
test('a batted object can be reclaimed or redirected only while incoming', () => {
  const g = new SpellGraph()
  const ball = g.add('orb', 750, { payload: 'stone' })
  assert.equal(g.resolve('catch rock').target, ball)
  assert.equal(g.resolve('reverse boulder').target, ball)
  assert.equal(g.resolve('reflect barrel'), undefined)
  g.remove(ball)
  assert.equal(g.resolve('catch rock'), undefined)
})

test('aim clauses support aliases and typo repair without falling back to the front', () => {
  const g = new SpellGraph()
  g.add('stone', 100)
  assert.equal(g.resolve('toss the rock at the ward').aim, 'shield')
  assert.equal(g.resolve('yeet stone at the elder').aim, 'elder')
  assert.equal(g.resolve('throw rock at charging imp').aim, 'charging')
  assert.equal(g.repair('thorw rock at closest enemy').aim, 'nearest')
  assert.equal(g.resolve('throw rock at banana'), undefined)
  assert.equal(g.repair('throw rock at banana'), null)
})

test('shoot alone fires a spark while a named projectile still throws', () => {
  const g = new SpellGraph()
  assert.equal(g.resolve('SHOOT!').verb, 'spark')
  assert.equal(g.resolve('shoot at closest enemy').aim, 'nearest')
  assert.equal(g.resolve('shoot at caster').verb, 'spark')
  assert.equal(g.resolve('shoot rock'), undefined)
  const rock = g.add('stone', 300)
  assert.equal(g.resolve('shoot rock').target, rock)
  assert.equal(g.resolve('shoot rock at shield').verb, 'throw')
})

test('shoot intercepts the matching incoming object ahead of a ground item', () => {
  const g = new SpellGraph()
  const stone = g.add('stone', 420)
  const incoming = g.add('orb', 840, { payload: 'stone' })
  for (const s of [
    'shoot',
    'shoot rock',
    'shoot at the rock',
    'shoot incoming stone',
    'shoot projectile',
    'zap boulder',
  ]) {
    assert.equal(g.resolve(s).verb, 'shoot')
    assert.equal(g.resolve(s).target, incoming)
  }
  assert.equal(g.resolve('shoot barrel'), undefined)
  assert.equal(g.resolve('shoot rock at shield').target, stone)
  assert.equal(g.resolve('shoot at closest enemy').verb, 'spark')
  g.remove(incoming)
  assert.equal(g.resolve('shoot rock').target, stone)
  assert.equal(g.resolve('shoot').verb, 'spark')
  assert.equal(g.resolve('shoot at rock'), undefined)
  const curse = g.add('orb', 1000)
  assert.equal(g.resolve('shoot orb').target, curse)
  assert.equal(g.resolve('shoot rock').target, stone)
})

test('creature actions require the matching live material', () => {
  const g = new SpellGraph()
  for (const [part, text] of [
    ['wings', 'steal flame'],
    ['spores', 'harvest spores'],
    ['shell', 'break shell'],
    ['seeds', 'plant seeds'],
    ['vines', 'freeze roots'],
    ['crystal', 'charge crystal'],
  ]) {
    assert.equal(g.resolve(text), undefined)
    const o = g.add(part, 420)
    assert.equal(g.resolve(text).target, o)
    g.remove(o)
    assert.equal(g.resolve(text), undefined)
  }
  g.add('crystal', 420, { charged: true })
  assert.equal(g.resolve('spark prism'), undefined)
  assert.equal(g.resolve('blast gem').verb, 'blast')
})

test('picking up items unlocks their uses and preserves the held target', () => {
  const g = new SpellGraph()
  const fruit = g.add('berry', 300)
  assert.equal(g.resolve('pick up fruit').target, fruit)
  assert.equal(g.resolve('feed mole'), undefined)
  g.remove(fruit)
  const held = g.add('berry', 90, { held: true })
  assert.equal(g.resolve('give berry to mole').target, held)
  assert.equal(g.resolve('put down berry').target, held)
  g.remove(held)
  g.add('stone', 450)
  const carried = g.add('stone', 90, { held: true })
  assert.equal(g.resolve('throw rock').target, carried)
})

test('foundry materials use local names and keep the forest vocabulary usable', () => {
  const g = new SpellGraph()
  const scrap = g.add('scrap', 300)
  const drum = g.add('drum', 500)
  const burner = g.add('burner', 700)
  g.add('enemy', 0)
  for (const name of ['gear', 'scrap', 'scrap metal', 'rock', 'cog', 'steel gear']) {
    assert.equal(g.resolve('throw big ' + name + ' at shield').target, scrap)
  }
  for (const text of ['fire drum', 'ignite oil drum', 'burn barrel']) {
    const spell = g.resolve(text)
    assert.equal(spell.target, drum)
    assert.equal(spell.source, burner)
  }
  assert.equal(g.resolve('fire enemy').source, burner)
  assert.equal(g.resolve('throw fire').target, burner)
  assert.equal(g.resolve('oil').target, drum)
  const rock = g.add('stone', 90, { held: true })
  assert.equal(g.resolve('throw rock').target, rock)
  assert.equal(g.resolve('throw scrap').target, scrap)
  g.add('orb', 650, { payload: 'scrap' })
  assert.equal(g.resolve('shoot cog').verb, 'shoot')
})

test('word recognition includes aliases and targets even when their cast is unavailable', () => {
  const g = new SpellGraph()
  for (const word of ['Yeet', 'toss', 'rock', 'imp-rush', 'caster', 'core', 'closest', 'piston'])
    assert.equal(g.recognizesWord(word), true, word)
  for (const word of ['yee', 'yeett', 'rockx', ' ', ''])
    assert.equal(g.recognizesWord(word), false, word)
  assert.equal(g.resolve('yeet rock'), undefined)
  g.add('stone', 410)
  assert.equal(g.resolve('yeet rock').verb, 'throw')
})

test('failed actions distinguish missing opportunities, objects and unknown words', () => {
  const g = new SpellGraph()
  assert.equal(g.unavailable('reverse'), 'Nothing to reverse')
  const belt = g.add('belt', 0)
  assert.equal(g.unavailable('reverse'), 'Reverse what?')
  g.remove(belt)
  assert.equal(g.unavailable('reverse'), 'Nothing to reverse')
  assert.equal(g.unavailable('take'), 'Nothing to take')
  assert.equal(g.unavailable('pick up'), 'Nothing to pick up')
  assert.equal(g.unavailable('catch'), 'No incoming projectile')
  assert.equal(g.unavailable('reverse rush'), 'Nobody is charging')
  assert.equal(g.unavailable('grab berry'), 'No berry here')
  assert.equal(g.unavailable('yeet rock at shield'), 'No rock here')
  const berry = g.add('berry', 0)
  assert.equal(g.unavailable('take'), 'Take what?')
  assert.equal(g.unavailable('polish berry'), 'Cannot “polish” berry · unknown action')
  assert.equal(g.failure('polish berry').unknown, true)
  assert.equal(g.failure('take flibbert').unknown, true)
  assert.equal(g.unavailable('throw berry'), 'Cannot throw berry')
  g.remove(berry)
  g.add('berry', 0, { held: true })
  assert.equal(g.unavailable('take berry'), 'Already carrying berry')
  assert.equal(g.unavailable('take'), 'Nothing to take')
  g.add('stone', 0)
  assert.equal(g.unavailable('throw rock at fridge'), 'Unknown target “fridge”')
  assert.equal(g.unavailable('take rock at enemy'), 'That spell cannot be aimed')
})

test('cached spell options follow membership and projectile payload changes', () => {
  const g = new SpellGraph()
  const rock = g.add('stone', 0)
  const choices = g.choices()
  rock.x += 120
  assert.equal(g.choices(), choices)
  g.remove(rock)
  assert.equal(g.resolve('throw rock'), undefined)
  const orb = g.add('orb', 600)
  assert.equal(g.resolve('catch rock'), undefined)
  orb.payload = 'stone'
  assert.equal(g.resolve('catch rock').target, orb)
  g.remove(orb)
  assert.equal(g.resolve('catch rock'), undefined)
})
