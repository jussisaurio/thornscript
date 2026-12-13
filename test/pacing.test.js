const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const sim = require('../scripts/simulator').createSimulator()

test('every practice destination has a unique name and a design rationale', () => {
  const ids = sim.stages.map((stage) => stage.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const stage of sim.stages) {
    assert.match(stage.id, /^[a-z]+$/)
    assert.ok(stage.why?.trim(), stage.name)
  }
})

test('hit protection prevents a double hit and Encore only rescues once per world', () => {
  const state = vm.createContext({
    life: 5,
    level: 0,
    unlimitedHearts: false,
    gold: 'gold',
    refresh() {},
    float() {},
    note() {},
    modal(kind) {
      state.ended = kind
    },
  })
  const run = (code) => vm.runInContext(code, state)
  for (const file of ['intermission', 'perks', 'campaign', 'encounter'])
    run(fs.readFileSync(require.resolve('../src/' + file + '.js'), 'utf8'))
  assert.equal(run('hurtPlayer();hurtPlayer();life'), 4)
  assert.equal(run('progress.safe'), 2.5)
  assert.equal(run('progress.safe=0;life=1;progress.perks.add("encore");hurtPlayer();life'), 1)
  assert.equal(run('progress.safe=0;level=stages.findIndex(s=>s.world===2);hurtPlayer();life'), 1)
  assert.equal(run('progress.safe=0;hurtPlayer();life'), 0)
  assert.equal(state.ended, 'lost')
})

test('perk bonus belongs to a single run', () => {
  const zap = (perks) => sim.run(['zap'], { wave: 1, perks, seconds: 1.55 }).damage
  assert.equal(zap(['variety']), 2)
  assert.equal(zap([]), 1)
})

test('player trials spend time thinking and typing before submitting a seeded typo', () => {
  const player = { wpm: 30, think: 1, typo: 1, vocabulary: ['shoot'] }
  const trial = () => sim.run([], { wave: 1, player, trace: true, seconds: 6 }).events
  const events = trial()
  assert.deepEqual(events, trial())
  assert.equal(events[0].intended, 'shoot')
  assert.notEqual(events[0].text, 'shoot')
  assert.ok(events[0].at > 2.4)
})

test('automatic rewards are unique, seeded and awarded only after milestones', () => {
  const perks = (wave, seed = 1) =>
    Array.from(
      sim.run(['zap'], { wave, seed, simulateRewards: true, trace: true, seconds: 0.1 }).perks
    )
  assert.deepEqual(perks(3), [])
  const earned = perks(16)
  assert.equal(new Set(earned).size, 5)
  assert.deepEqual(earned, perks(18))
  assert.deepEqual(perks(4), earned.slice(0, 1))
  assert.notDeepEqual(earned, perks(16, 1234))
})

test('permanent perks survive new runs, filter bad saves and work without storage', () => {
  let save = '["sustain","made-up","sustain"]'
  const state = vm.createContext({
    window: {
      localStorage: {
        getItem: () => save,
        setItem: (key, value) => {
          save = value
        },
      },
    },
    streak: 1,
  })
  const run = (code) => vm.runInContext(code, state)
  for (const file of ['intermission', 'perks'])
    run(fs.readFileSync(require.resolve('../src/' + file + '.js'), 'utf8'))
  assert.equal(run('unlocked.size'), 1)
  assert.equal(run('unlockLegacy("recall")'), true)
  assert.deepEqual(JSON.parse(save), ['sustain', 'recall'])
  assert.equal(run('progress=newRun();progress.mana=0;startMeasure();progress.mana'), 1)
  assert.equal(run('window.localStorage=null;unlockLegacy("retort")'), false)
  assert.equal(run('rewardComeback("please stop")'), 1)
  assert.equal(run('readLegacies().size'), 0)
})

test('opening replies leave time for Enter before the first hit, including attacks by other enemies', () => {
  const openings = sim.stages.map((_, i) => sim.observeOpening(i + 1))
  assert.equal(openings[1].line, undefined)
  for (const o of openings) {
    const stage = sim.stages[o.wave - 1]
    if (!stage.focus) continue
    assert.ok(o.hit >= 9, stage.name)
    if (o.taunt) assert.ok(o.taunt >= stage.opening, stage.name)
  }
  assert.equal(openings.at(-1).speaker, 'king')
  for (const { name, hit, line, speaker, taunt, wave } of openings) {
    assert.ok(hit > 0, name)
    if (!line) continue
    const wpm = ['elder', 'king'].includes(speaker) ? 60 : sim.stages[wave - 1].quiet ? 30 : 45
    assert.ok(taunt + 0.75 + ((line.length + 1) * 12) / wpm <= hit, name + ' ' + line)
  }
})

test('feeding before the charge breaks the incoming ward, while ordinary attacks leave it intact', () => {
  const fed = sim.run(['take berry', 'feed mole'], { wave: 12, wpm: 30, seconds: 10, trace: true })
  assert.equal(fed.life, 5)
  assert.ok(fed.combos.includes('Tunnel friend'))
  assert.equal(fed.foes.find((f) => f.role === 'guard').guard, false)
  const alone = sim.run(['take berry'], { wave: 12, seconds: 11, trace: true })
  assert.equal(alone.remainingWards, 1)
  assert.equal(alone.foes.filter((f) => f.x < 1450).length, 1)
})
test('the first rush, bell, flute and belt have room for a deliberate reply', () => {
  for (const [wave, words, combo] of [
    [5, ['reverse'], 'Turnabout'],
    [13, ['take bell', 'ring bell'], 'Homeward call'],
    [14, ['take flute', 'play flute'], 'Duet'],
    [16, ['reverse belt'], 'Return to sender'],
  ]) {
    const r = sim.run(words, { wave, wpm: 30, seconds: 10, trace: true })
    assert.equal(r.low, 5, String(wave))
    assert.ok(r.combos.includes(combo), String(wave))
  }
})

test('the score reveal staggers values, lands on exact totals and honors reduced motion', () => {
  const state = vm.createContext({ window: {}, note() {} })
  const run = (code) => vm.runInContext(code, state)
  run(fs.readFileSync(require.resolve('../src/intermission.js'), 'utf8'))
  const values = [42, 94, 5, 20, 106]
  const nodes = values.map(() => ({ classList: { contains: () => false, add() {} } }))
  state.nodes = nodes
  state.values = values
  const read = () => nodes.map((n) => Number(n.textContent))
  run('tally={nodes,values,start:0,beat:500};updateTally(0)')
  assert.deepEqual(read(), [0, 0, 0, 0, 0])
  run('updateTally(500)')
  assert.ok(read()[0] > 0 && read()[0] < 42 && read()[4] === 0)
  run('updateTally(2000)')
  assert.deepEqual(read(), values)
  assert.equal(run('tally'), null)
  run('tally={nodes,values,start:0,beat:500,reduced:true};updateTally(0)')
  assert.deepEqual(read(), values)
})

test('profile players can interrupt Old Timber by typing the full taunt', () => {
  const player = { ...require('../scripts/players').profiles[3], typo: 0 }
  const r = sim.run([], { wave: 2, player, trace: true })
  assert.ok(r.events.some((e) => e.text === 'shiver me timbers' && e.accepted))
  assert.ok(r.combos.includes('Last word'))
})

test('enemy speed scales walking, rushes and orb timing without speeding up status clocks', () => {
  const source = ['pacing', 'encounter'].map((name) =>
    fs.readFileSync(require.resolve('../src/' + name + '.js'), 'utf8')
  ).join('\n')
  function step(search) {
    const foe = { x: 900, speed: 100, cast: 0, slow: 0, hp: 1, rushed: true, wet: 1, role: 'hex' }
    const dash = { ...foe, dash: true }
    const noop = () => {}
    const state = {
      catalog: require('../src/content').worldContent,
      window: { location: { search } }, URLSearchParams, foes: [foe, dash],
      level: 0, stages: [{}], progress: {}, beat: 1, ward: null, orb: null, orbTimer: 2,
      species: { hex: true }, graph: { index: new Map(), add: noop }, moveFoe: noop, creatureStep: noop, syncParts: noop,
      refresh: noop,
    }
    const flight = vm.runInNewContext(source + '\nadvanceThreats(0.1); orbFlight({flight: 3.6}, {})', state)
    return [foe.x, dash.x, state.orbTimer, flight, foe.wet]
  }
  assert.deepEqual(step(''), [891, 828.9, 1.91, 4, 0.9])
  assert.deepEqual(step('?enemySpeed=1'), [890, 821, 1.9, 3.6, 0.9])
  for (const bad of ['0', 'NaN', '-1', '99']) assert.deepEqual(step('?enemySpeed=' + bad), step(''))
})
