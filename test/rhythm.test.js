const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const clock = vm.runInNewContext(
  fs.readFileSync(require.resolve('../src/rhythm.js'), 'utf8') +
    ';({soundtrack,musicLibrary,beatAt,fillDelays,travelProgress,landing,set(s,t){song=s;musicTime=t}})'
)

test('each song follows its local tempo through the final riff', () => {
  for (const song of clock.musicLibrary) {
    song.marks.forEach((t, i) => assert.equal(clock.beatAt(t, song), i * 8))
    for (let t = 0; t < song.grid.at(-1) - 1; t += 0.137) {
      clock.set(song, t)
      for (const duration of [0.28, 0.425, 0.59, 2.7, 3.7]) {
        const flight = clock.landing(duration)
        assert.ok(
          Math.abs(flight - duration) <=
            0.25 * Math.max(...song.grid.slice(1).map((end, i) => end - song.grid[i])) + 1e-6
        )
        const grid = clock.beatAt(t + flight, song) * 2
        assert.ok(Math.abs(grid - Math.round(grid)) < 0.02)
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

test('rolls follow straight sixteenths through all recordings', () => {
  for (const song of clock.musicLibrary)
    for (const t of [0.09, 50.7, 115.08, 188.44, song.grid.at(-1) - 1]) {
      const delays = clock.fillDelays(t, song)
      assert.equal(delays[0], 0)
      assert.equal(delays.length, 4)
      for (let i = 1; i < 4; i++) {
        const gap = clock.beatAt(t + delays[i], song) - clock.beatAt(t + delays[i - 1], song)
        assert.ok(Math.abs(gap - 0.25) < 0.001)
      }
    }
})

test('Ironworks follows the accelerating Midnight Ember Falls recording', () => {
  const track = clock.soundtrack[1]
  assert.equal(track.file, 'midnight-ember-falls')
  for (const [seconds, beat] of [
    [15.319, 32],
    [121.229, 256],
    [233.286, 496],
  ]) {
    assert.ok(Math.abs(clock.beatAt(seconds, track) - beat) < 0.02)
  }
})

test('Aether follows the changing pulse and final slowdown', () => {
  const forest = clock.soundtrack[0]
  assert.equal(forest.file, 'aether')
  for (const [t, b] of [
    [7.422, 16],
    [58.703, 128],
    [124.578, 272],
    [197.53, 432],
    [201.788, 441],
    [203.942, 445],
    [207.086, 450],
  ]) {
    assert.ok(Math.abs(clock.beatAt(t, forest) - b) < 0.03)
  }
})

test('forest rotates while Ironworks loops Midnight until the Crown switches to Chalk Six', () => {
  const state = vm.createContext({
    window: { Audio: true },
    track: {},
    $: () => ({}),
    syncMusic() {},
  })
  const run = (source) => vm.runInContext(source, state)
  run(fs.readFileSync(require.resolve('../src/rhythm.js'), 'utf8'))
  assert.equal(run('rotateOpener();song.file'), 'aether')
  assert.equal(run('rotateOpener();song.file'), 'spyboys')
  assert.equal(run('track.ended=true;continuePlaylist();cueSong(1);song.file'), 'aether')
  assert.equal(state.track.loop, false)
  assert.equal(run('rotateOpener();song.file'), 'spyboys')
  assert.equal(run('cueSong(2);song.file'), 'midnight-ember-falls')
  assert.equal(state.track.loop, true)
  assert.equal(run("musicTime=42;continuePlaylist();cueSong(2,'sorting');musicTime"), 42)
  assert.equal(run("cueSong(2,'crown');song.file"), 'chalk-six')
  assert.equal(run('musicTime'), 0)
  assert.equal(state.track.loop, true)
  assert.equal(run('continuePlaylist();song.file'), 'chalk-six')
  assert.equal(run('cueSong(1);song.file'), 'spyboys')
  assert.equal(state.track.loop, false)
})

test('Chalk Six follows the accelerating half-time pulse', () => {
  const track = clock.musicLibrary.find((t) => t.file === 'chalk-six')
  for (const [t, b] of [
    [4.846, 8],
    [56.276, 96],
    [111.919, 192],
    [167.088, 288],
  ])
    assert.ok(Math.abs(clock.beatAt(t, track) - b) < 0.02)
})

test('a stalled media clock cannot trap the player in the intro', () => {
  const track = { currentTime: 0, readyState: 2, paused: false }
  const clock = vm.runInNewContext(
    fs.readFileSync(require.resolve('../src/rhythm.js'), 'utf8') +
      ';({ advanceMusic, read: () => musicTime })',
    { window: { Audio: true }, track }
  )
  for (let i = 0; i < 180; i++) clock.advanceMusic(1 / 60)
  assert.ok(clock.read() > 2.9)
  track.currentTime = 3.5
  clock.advanceMusic(1 / 60)
  assert.equal(clock.read(), 3.5)
})
