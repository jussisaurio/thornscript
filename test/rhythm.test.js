const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const clock = vm.runInNewContext(
  fs.readFileSync(require.resolve('../src/rhythm.js'), 'utf8') +
    ';({soundtrack,beatAt,fillDelays,travelProgress,landing,set(s,t){song=s;musicTime=t}})'
)

test('each song follows its local tempo through the final riff', () => {
  for (const song of clock.soundtrack) {
    song.marks.forEach((t, i) => assert.equal(clock.beatAt(t, song), i * 8))
    for (let t = 0; t < song.marks.at(-1) - 1; t += 0.137) {
      clock.set(song, t)
      for (const duration of [0.28, 0.425, 0.59, 2.7, 3.7]) {
        const flight = clock.landing(duration)
        assert.ok(Math.abs(flight - duration) <= 0.126)
        const eighths = clock.beatAt(t + flight, song) * 2
        assert.ok(Math.abs(eighths - Math.round(eighths)) < 0.02)
      }
    }
  }
  assert.equal(clock.beatAt(2.1, { bpm: 90, offset: 0.1 }), 3)
})

test('looping a song mid-flight keeps the projectile moving forward', () => {
  const shot = { startTime: 202, duration: 0.5, t: 0.5 }
  clock.set(clock.soundtrack[0], 0.02)
  assert.equal(clock.travelProgress(shot), 0.5)
  clock.set(clock.soundtrack[0], 0.28)
  assert.equal(clock.travelProgress(shot), 1)
})

test('all four contacts stay one sixteenth apart across tempo drift', () => {
  for (const song of clock.soundtrack)
    for (const t of [0.09, 50.7, 115.08, 188.44]) {
      const delays = clock.fillDelays(t, song)
      assert.equal(delays[0], 0)
      assert.equal(delays.length, 4)
      for (let i = 1; i < 4; i++) {
        const gap = clock.beatAt(t + delays[i], song) - clock.beatAt(t + delays[i - 1], song)
        assert.ok(Math.abs(gap - 0.25) < 0.001)
      }
    }
})
