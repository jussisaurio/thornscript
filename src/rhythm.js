// Nominal tempo plus measured times (seconds) every eight beats. Interpolate
// between markers so a live tempo drift doesn't accumulate over the song.
const spyboys = {
  file: 'spyboys',
  title: 'Spyboys From Hell',
  bpm: 120,
  offset: 0.09,
  marks: [
    0.09, 4.061, 8.041, 12.018, 15.999, 19.985, 23.964, 27.941, 31.911, 35.892, 39.853, 43.811,
    47.782, 51.753, 55.717, 59.679, 63.646, 67.619, 71.577, 75.549, 79.513, 83.48, 87.448, 91.407,
    95.372, 99.337, 103.309, 107.27, 111.224, 115.195, 119.156, 123.113, 127.072, 131.04, 134.991,
    138.954, 142.909, 146.87, 150.826, 154.781, 158.731, 162.672, 166.653, 170.586, 174.543,
    178.486, 182.447, 186.385, 190.334, 194.273, 198.23, 202.204,
  ],
}
const aether = {
  file: 'aether',
  title: 'Aether',
  bpm: 131.25,
  offset: 0.038,
  // Eight-beat anchors through the last fast riff, then individual beats
  // as the drummer pulls back. Resume the main pulse under the ringing chord.
  marks: [
    0.038, 3.761, 7.432, 11.077, 14.74, 18.403, 22.068, 25.732, 29.395, 33.057, 36.718, 40.383,
    44.047, 47.711, 51.375, 55.039, 58.703, 62.367, 66.032, 69.698, 73.364, 77.026, 80.688, 84.352,
    88.014, 91.674, 95.333, 98.992, 102.651, 106.308, 109.966, 113.624, 117.281, 120.927, 124.578,
    128.226, 131.878, 135.534, 139.187, 142.839, 146.492, 150.144, 153.792, 157.442, 161.091,
    164.739, 168.384, 172.032, 175.676, 179.32, 182.964, 186.606, 190.25, 193.893, 197.53,
  ],
  outro: [
    197.994, 198.45, 198.912, 199.39, 199.856, 200.33, 200.82, 201.294, 201.788, 202.298, 202.83,
    203.4, 203.942, 204.546, 205.224, 205.97, 206.442, 207.086, 207.544,
  ],
}
const chalk = {
  file: 'chalk-six',
  title: 'Chalk Six',
  bpm: 103.5,
  offset: 0.155,
  // Half-time pulse. The double-time riff moves from ~205 to ~209 BPM.
  marks: [
    0.155, 4.846, 9.542, 14.238, 18.929, 23.611, 28.281, 32.954, 37.629, 42.301, 46.972, 51.616,
    56.276, 60.936, 65.583, 70.219, 74.862, 79.505, 84.146, 88.783, 93.416, 98.051, 102.672,
    107.297, 111.919, 116.539, 121.146, 125.758, 130.364, 134.936, 139.517, 144.075, 148.682,
    153.25, 157.858, 162.482, 167.088, 171.694,
  ],
}
const forestOptions =
  typeof window !== 'undefined' && window.location
    ? new URLSearchParams(window.location.search)
    : null
const forestTrack = [aether, spyboys].find((s) => s.file === forestOptions?.get('music')) || aether
const pinnedForest = forestOptions?.get('loop') === '1'
const otherForestTrack = (s) => (s === aether ? spyboys : aether)
const rotationKey = 'thornscript.nextForestTrack'
let nextOpener = forestTrack
let firstStart = true
function selectForestTrack(source) {
  soundtrack[0] = source
  nextOpener = otherForestTrack(source)
  try {
    window.localStorage.setItem(rotationKey, nextOpener.file)
  } catch {}
  cueSong(1)
}
function rotateOpener() {
  if (pinnedForest || !window.Audio) return
  // A music link selects the first song. Only an explicit loop pins it.
  if (!firstStart || !forestOptions?.has('music')) {
    try {
      const stored = window.localStorage.getItem(rotationKey)
      if (stored) nextOpener = stored === spyboys.file ? spyboys : aether
    } catch {}
  }
  firstStart = false
  selectForestTrack(nextOpener)
}
function configureTrack() {
  track.loop = pinnedForest || song === midnight || song === chalk
  track.src = musicFile(song)
  $('music').title = 'Music · ' + song.title
}
function continuePlaylist() {
  if (!track.loop && track.ended) selectForestTrack(otherForestTrack(song))
}
const soundtrack = [
  forestTrack,
  {
    file: 'midnight-ember-falls',
    title: 'Midnight Ember Falls v2 (Remastered)',
    // 496 beats across 233.21 seconds. The recording accelerates from ~126 to ~129.
    bpm: 127.61,
    offset: 0.072,
    marks: [
      0.072, 3.893, 7.704, 11.513, 15.319, 19.127, 22.934, 26.741, 30.544, 34.347, 38.146, 41.944,
      45.738, 49.527, 53.311, 57.092, 60.873, 64.651, 68.43, 72.208, 75.988, 79.767, 83.543, 87.321,
      91.097, 94.868, 98.639, 102.408, 106.173, 109.94, 113.701, 117.466, 121.229, 124.985, 128.743,
      132.503, 136.259, 140.013, 143.764, 147.515, 151.267, 155.015, 158.76, 162.503, 166.246,
      169.988, 173.724, 177.459, 181.188, 184.921, 188.648, 192.376, 196.1, 199.824, 203.547,
      207.267, 210.99, 214.71, 218.428, 222.144, 225.857, 229.571, 233.286,
    ],
  },
]
let song = soundtrack[0],
  musicTime = 0,
  accents = []
// Expand the small anchor table once. The same piecewise linear clock drives
// rendering and its inverse schedules contacts across tempo changes.
const midnight = soundtrack[1]
const musicLibrary = [aether, spyboys, midnight, chalk]
for (const track of musicLibrary) {
  const { marks, outro = [] } = track
  track.grid = marks
    .slice(1)
    .flatMap((end, i) => Array.from({ length: 8 }, (_, j) => marks[i] + ((end - marks[i]) * j) / 8))
  track.grid.push(marks.at(-1), ...outro)
}
function beatAt(t, { grid, bpm, offset } = song) {
  if (!grid) return ((t - offset) * bpm) / 60
  let i = Math.max(0, Math.min(grid.length - 2, Math.floor((t * bpm) / 60)))
  while (i < grid.length - 2 && grid[i + 1] < t) i++
  while (i && grid[i] > t) i--
  return i + (t - grid[i]) / (grid[i + 1] - grid[i])
}
function timeAtBeat(b, { grid, bpm, offset } = song) {
  if (!grid) return offset + (b * 60) / bpm
  const i = Math.max(0, Math.min(grid.length - 2, Math.floor(b)))
  return grid[i] + (b - i) * (grid[i + 1] - grid[i])
}
function secondsPerBeat(t = musicTime, source = song) {
  const b = Math.floor(beatAt(t, source))
  return timeAtBeat(b + 1, source) - timeAtBeat(b, source)
}
function musicFile(source) {
  const key = 'art/' + source.file
  const opus = window.thornAssets?.[key + '.ogg']
  if (opus && track.canPlayType('audio/ogg; codecs="opus"')) return opus
  return window.thornAssets?.[key + '.mp3'] || key + '.mp3'
}
function cueSong(world, stageId) {
  playTrack(stageId === 'crown' ? chalk : soundtrack[world - 1])
}
function playTrack(next) {
  if (next === song) return
  song = next
  musicTime = 0
  if (!window.Audio) return
  configureTrack()
  syncMusic()
}
let lastMediaTime = -1
function advanceMusic(dt) {
  musicTime += dt
  if (window.Audio && !track.paused && track.readyState >= 2) {
    // Follow the media clock, including after a loop, without jitter between frames.
    // A buffered track can remain "playing" with a stalled device clock.
    // Repeated samples must never rewind the intro or a projectile.
    const sampled = track.currentTime
    if (sampled === lastMediaTime) return
    lastMediaTime = sampled
    const delta = sampled - musicTime
    musicTime += Math.abs(delta) > 0.09 ? delta : delta * 0.25
  }
}
// Both arrangements use eighth-note landings and straight sixteenth-note rolls.
function landing(delay, division = 2) {
  const b = beatAt(musicTime + delay)
  const target = Math.round(b * division) / division
  return Math.max(0.001, timeAtBeat(target) - musicTime)
}
// A counter takes effect on Enter. Its burst follows the shortest subdivision.
function accent(x, y, color, large) {
  accents.push({ x, y, color, large, at: musicTime + landing(0.064, 4) })
}
function playAccents() {
  for (let i = accents.length - 1; i >= 0; i--) {
    const a = accents[i]
    if (a.at > musicTime && a.at - musicTime < 0.2) continue
    accents.splice(i, 1)
    impact(a.x, a.y, a.color, a.large)
  }
}
function travelProgress(o) {
  // If the track looped during flight, re-anchor at the current position.
  if (musicTime < o.startTime) o.startTime = musicTime - o.t * o.duration
  return Math.min(1, Math.max(o.t, (musicTime - o.startTime) / o.duration))
}
function contact(f) {
  if (f.hitAt === undefined) f.hitAt = musicTime + landing(0.064, 4)
  if (f.hitAt > musicTime && f.hitAt - musicTime < 0.2) return false
  delete f.hitAt
  return true
}

// Vary the length of the roll, with exactly one contact per subdivision.
const grooves = [4, 3, 5, 2, 6]
let grooveIndex = 0
function nextGroove() {
  const count = grooves[grooveIndex]
  grooveIndex = (grooveIndex + 1) % grooves.length
  return count
}
function fillDelays(t, source = song, pattern = grooves[0]) {
  const b = beatAt(t, source)
  return Array.from({ length: pattern }, (_, i) =>
    i === 0 ? 0 : timeAtBeat(b + i / 4, source) - t
  )
}
