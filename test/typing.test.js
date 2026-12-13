const test = require('node:test')
const assert = require('node:assert/strict')
const { TypingSpeed } = require('../src/typing')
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

test('typo mana spends automatically and recharges after three clean casts', () => {
  const events = sim.run(['thorw rock', 'thorw barrel', 'zap', 'zap', 'rain', 'thorw barrel'], {
    wave: 1,
    trace: true,
    wpm: 180,
    seconds: 5,
  }).events
  assert.deepEqual(
    Array.from(events.slice(0, 6), (e) => [e.accepted, e.mana, e.streak]),
    [
      [true, 0, 0],
      [false, 0, 0],
      [true, 0, 1],
      [true, 0, 2],
      [true, 1, 3],
      [true, 0, 0],
    ]
  )
})
test('mana caps at two and exact casts keep counting', () => {
  const events = sim.run(['rain', 'freeze enemy', 'shatter enemy', 'zap', 'zap', 'throw rock'], {
    wave: 2,
    trace: true,
    wpm: 180,
    seconds: 5,
  }).events
  assert.equal(events[5].mana, 2)
  assert.equal(events[5].streak, 6)
})
