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
    file: 'groove',
    title: 'DT Groove',
    bpm: 120,
    offset: 0.041,
    marks: [
      0.041, 4.042, 8.039, 12.04, 16.039, 20.038, 24.04, 28.04, 32.039, 36.04, 40.038, 44.037,
      48.038, 52.039, 56.036, 60.036, 64.037, 68.039, 72.034, 76.035, 80.039, 84.037, 88.035,
      92.034, 96.029, 100.027, 104.025, 108.023, 112.026, 116.024, 120.025, 124.021, 128.016,
      132.01, 136.011, 140.005, 144.001, 148.002, 151.998, 155.997, 159.995, 163.994, 167.986,
      171.984, 175.98, 179.978, 183.974, 187.973, 191.971, 195.969, 199.962, 203.958, 207.962,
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
function cueSong(boss) {
  const next = soundtrack[Number(boss)]
  if (next === song) return
  song = next
  musicTime = 0
  if (!window.Audio) return
  track.src = 'art/' + song.file + '.mp3'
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
// Fit travel to a nearby eighth note. Short contact animations use sixteenths.
function landing(delay, division = 2) {
  const b = beatAt(musicTime + delay)
  const target = Math.round(b * division) / division
  return Math.max(0.001, delay + ((target - b) * 60) / song.bpm)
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

// Vary the length of the roll, with exactly one contact per sixteenth.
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
