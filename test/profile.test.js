const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

test('frame profiling is opt-in and reports only the latest frames', () => {
  const script = fs.readFileSync(require.resolve('../src/profile.js'), 'utf8')
  function open(search) {
    const window = { location: { search } }
    vm.runInNewContext(script, { window, URLSearchParams })
    return window.thornPerf
  }
  assert.equal(open(''), undefined)
  const meter = open('?profile=1')
  meter.record(90, 0, 0, 0, 0, 0)
  for (let i = 1; i <= 600; i++) meter.record(i, 3, 5, 6, 14, 17)
  const row = meter.report()
  assert.equal(row.frames, 600)
  assert.equal(row.frame.p50, 300)
  assert.equal(row.frame.p95, 570)
  assert.equal(row.simulation.p50, 2)
  assert.equal(row.hud.p50, 1)
  assert.equal(row.draw.p50, 8)
  assert.equal(row.bot.p50, 3)
  meter.reset()
  assert.equal(meter.report().frames, 0)
})
