// Nominal tempo plus measured times (seconds) every eight beats. Interpolate
// between markers so a live tempo drift doesn't accumulate over the song.
const soundtrack = [
  {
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
  },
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
function beatAt(t, { marks, bpm, offset } = song) {
  if (!marks) return ((t - offset) * bpm) / 60
  let i = Math.max(0, Math.min(marks.length - 2, Math.floor((t * bpm) / 480)))
  while (i < marks.length - 2 && marks[i + 1] < t) i++
  while (i && marks[i] > t) i--
  return 8 * (i + (t - marks[i]) / (marks[i + 1] - marks[i]))
}
function secondsPerBeat(t = musicTime, source = song) {
  const { marks, bpm } = source
  if (!marks) return 60 / bpm
  const i = Math.max(0, Math.min(marks.length - 2, Math.floor(beatAt(t, source) / 8)))
  return (marks[i + 1] - marks[i]) / 8
}
function musicFile(source) {
  const key = 'art/' + source.file
  const opus = window.thornAssets?.[key + '.ogg']
  if (opus && track.canPlayType('audio/ogg; codecs="opus"')) return opus
  return window.thornAssets?.[key + '.mp3'] || key + '.mp3'
}
function cueSong(world) {
  const next = soundtrack[world - 1]
  if (next === song) return
  song = next
  musicTime = 0
  if (!window.Audio) return
  track.src = musicFile(song)
  $('music').title = 'Music · ' + song.title
  syncMusic()
}
function advanceMusic(dt) {
  musicTime += dt
  if (window.Audio && !track.paused && track.readyState >= 2) {
    // Follow the media clock, including after a loop, without jitter between frames.
    const delta = track.currentTime - musicTime
    musicTime += Math.abs(delta) > 0.09 ? delta : delta * 0.25
  }
}
// Both arrangements use eighth-note landings and straight sixteenth-note rolls.
function landing(delay, division = 2) {
  const b = beatAt(musicTime + delay)
  const target = Math.round(b * division) / division
  return Math.max(0.001, delay + (target - b) * secondsPerBeat(musicTime + delay))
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
  return Array.from({ length: pattern }, (_, position) => {
    const step = position / 4
    const target = b + step
    let at = t + (step * 60) / source.bpm
    for (let i = 0; i < 2; i++) at += ((target - beatAt(at, source)) * 60) / source.bpm
    return at - t
  })
}
