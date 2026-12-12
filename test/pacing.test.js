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
