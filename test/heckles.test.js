const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

function scene() {
  const speaker = { x: 1050, y: 0, role: 'elder', boss: true, root: 0, windup: 2 }
  const front = { x: 400 }
  const state = {
    speaker,
    front,
    foes: [front, speaker],
    camera: 0,
    input: { value: '' },
    level: 10,
    time: 0,
    phase: 'playing',
    rain: false,
    unlimitedHearts: false,
    graph: { select: () => [] },
    casts: 0,
    streak: 0,
    bestStreak: 0,
    castFlash: 0,
    orb: { caster: speaker },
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
      ';resetHeckles();updateHeckles();time=3;updateHeckles();({state:globalThis,rock(){lastRemark="stone"},updateHeckles,answerHeckle,get current(){return heckle},heckles})',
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
