const test = require('node:test')
const assert = require('node:assert/strict')
const { TypingSpeed, streakBonus } = require('../src/typing')
const sim = require('../scripts/simulator').createSimulator()

test('WPM measures typed characters including spaces and expires idle keys', () => {
  const meter = new TypingSpeed()
  meter.advance(100)
  meter.insert({ inputType: 'insertFromPaste', data: 'rain' })
  assert.equal(meter.live, 0)
  for (let i = 0; i < 15; i++) {
    meter.insert({ inputType: 'insertText', data: 'rock ' })
    meter.advance(1)
  }
  assert.equal(meter.live, 60)
  meter.advance(15)
  assert.equal(meter.live, 0)
  assert.equal(meter.average, 30)
  meter.reset()
  assert.equal(meter.average, 0)
})

test('a clean streak can be held, spent once or lost on a correction', () => {
  assert.deepEqual([3, 4, 7, 8, 11, 12, 17].map(streakBonus), [0, 2, 2, 5, 5, 8, 8])
  const run = (text, bankAt) =>
    sim.run(['push', 'push', 'push', 'push', 'rain', text], {
      trace: true,
      wpm: 120,
      seconds: 4.7,
      bankAt,
    }).events
  const spent = run('zap', 4)
  assert.equal(spent[4].streak, 5)
  assert.equal(spent[5].bonus, 2)
  assert.equal(spent[5].streak, 0)
  assert.equal(run('zap', 8)[5].streak, 6)
  const fixed = run('thorw rock', 4)[5]
  assert.equal(fixed.accepted, true)
  assert.equal(fixed.bonus, 0)
  assert.equal(fixed.streak, 0)
})
