const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

function scene() {
  const speaker = {
    x: 1050,
    y: 0,
    role: 'elder',
    boss: true,
    speed: 51,
    max: 54,
    root: 0,
    windup: 0,
  }
  const front = { x: 900, speed: 94 }
  const state = {
    speaker,
    front,
    foes: [front, speaker],
    camera: 0,
    input: { value: '' },
    level: 0,
    stages: [{ quiet: true }],
    time: 0,
    phase: 'playing',
    rain: false,
    unlimitedHearts: false,
    graph: { select: () => [] },
    casts: 0,
    streak: 0,
    bestStreak: 0,
    castFlash: 0,
    orbTimer: 2.5,
    orb: { caster: speaker, duration: 5.5, t: 0 },
    clearOrb() {
      state.orb = null
    },
    strike(f, amount) {
      f.damage = amount
    },
    rewardComeback() {
      return 0
    },
    note() {},
    syncRush() {},
    combo() {},
    float() {},
    refresh() {},
    tell() {},
  }
  return vm.runInNewContext(
    fs.readFileSync(require.resolve('../src/typing.js'), 'utf8') +
      '\n' +
      fs.readFileSync(require.resolve('../src/heckles.js'), 'utf8') +
      ';resetHeckles();updateHeckles();time=3;updateHeckles();({state:globalThis,rock(){lastRemark="stone"},updateHeckles,answerHeckle,get current(){return heckle},heckles,pickHeckle,tauntBudget})',
    state
  )
}
test('reply interrupts only the speaker, once', () => {
  const s = scene(),
    { speaker, front } = s.state
  const line = s.current.line
  assert.equal(s.answerHeckle('throw rock'), false)
  assert.equal(s.answerHeckle(line), true)
  assert.equal(speaker.windup, 0)
  assert.ok(speaker.damage > 0)
  assert.equal(front.damage, undefined)
  assert.equal(s.state.orb, null)
  assert.equal(s.answerHeckle(line), false)
  assert.equal(s.state.streak, 1)
})
test('late replies cannot transfer damage to another creature', () => {
  const s = scene(),
    { line } = s.current
  s.state.foes = [s.state.front]
  s.updateHeckles()
  assert.equal(s.current, null)
  assert.ok(s.answerHeckle(line))
  assert.equal(s.state.front.damage, undefined)
  assert.equal(s.state.casts, 0)
})
test('all heckles fit the spell box and a partial reply buys two seconds', () => {
  const s = scene()
  for (const line of Object.values(s.heckles).flat()) assert.match(line, /^[a-z ]{1,48}$/)
  s.state.input.value = s.current.line.slice(0, 4)
  s.state.time = s.current.end + 1
  s.updateHeckles()
  assert.ok(s.current)
  s.state.time += 2
  s.updateHeckles()
  assert.equal(s.current, null)
})

test('the second rock gets an immediate reaction unless the player is replying', () => {
  const s = scene()
  const line = s.current.line
  s.state.input.value = line.slice(0, 4)
  s.rock()
  s.updateHeckles()
  assert.equal(s.current.line, line)
  s.state.input.value = ''
  s.updateHeckles()
  assert.ok(s.heckles.stone.includes(s.current.line))
})

test('a silent guard cannot take the tree’s opening line', () => {
  const s = scene()
  s.state.orb = null
  s.state.foes = [{ silent: true, role: 'guard', x: 700 }]
  s.state.time = 40
  s.updateHeckles()
  s.state.time = 55
  s.updateHeckles()
  assert.equal(s.current, null)
  s.state.foes = [{ role: 'oak', x: 1200, speed: 72 }]
  s.updateHeckles()
  assert.equal(s.current.line, 'shiver me timbers')
})

test('time and enemy difficulty bound every pool, including context reactions', () => {
  const { tauntBudget, pickHeckle } = scene()
  const imp = { x: 1250, speed: 75, max: 2 }
  const guard = { ...imp, role: 'guard', max: 4 }
  const boss = { ...imp, role: 'king', max: 22 }
  const stage = { quiet: true }
  assert.deepEqual(
    [imp, guard, boss].map((f) => tauntBudget(f, stage, null).limit),
    [8, 16, 40]
  )
  for (const f of [imp, guard, boss]) {
    const { limit } = tauntBudget(f, stage, null)
    for (const context of ['', 'typo', 'stone', 'berry', 'rain', 'immortal']) {
      for (let i = 0; i < 30; i++) {
        const line = pickHeckle(f, context, limit)
        assert.ok(line.length <= limit && line.length >= Math.floor(limit * 0.55), line)
      }
    }
  }
})
test('imminent impacts, upcoming rushes and orbs shorten or suppress new taunts', () => {
  const { tauntBudget, pickHeckle } = scene()
  const f = { x: 920, speed: 90, role: 'bot', max: 8 }
  const budget = (props, orb) => tauntBudget({ ...f, ...props }, {}, orb).limit
  assert.ok(budget({}) < budget({ rushed: true }))
  assert.equal(budget({ windup: 0.68 }), 1)
  assert.equal(pickHeckle(f, 'stone', 1), 'l')
  assert.equal(pickHeckle(f, '', budget({ dash: true })), undefined)
  assert.equal(budget({}, { duration: 4, t: 0.5 }), 3)
  assert.ok(tauntBudget({ ...f, boss: true }, {}, null, 0.2).limit < 20)
})
