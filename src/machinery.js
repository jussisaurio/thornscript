// Each control has one charge per room. The belt and its gears share a drive.
function installMachinery(stage) {
  progress.plant = null
  if (!stage.controls) return
  progress.plant = { realm: stage.realm, reverse: 0, jam: 0, steam: 0, travel: 0, press: null }
  for (const name of stage.controls)
    graph.add(name, name === 'belt' ? 1100 : name === 'valve' ? 405 : 965)
}
const onLine = (f) => f.hp > 0 && f.x <= 1450 && !f.flurry && !f.reversed
const onBelt = (f) => onLine(f) && (f.role !== 'drone' || f.wet > 0)
function useMachine(verb, o) {
  const p = progress.plant
  if (!p || !['backdrive', 'jam', 'vent', 'slam'].includes(verb)) return false
  graph.remove(o)
  const beat = secondsPerBeat()
  if (verb === 'vent') {
    p.steam = 1.6
    exhaustSound()
    for (const f of foes.filter(onLine)) {
      if (f.oil) continue
      f.wet = 8
      f.slow = Math.max(f.slow, 3)
      if (f.role === 'drone') {
        f.cast = 0
        combo('Forced landing', 'Open a steam valve beneath a drone')
      }
    }
  } else if (verb === 'jam') {
    p.jam = beat * 10
    for (const f of foes.filter(onBelt)) {
      f.clamped = p.jam
      f.windup = 0
      f.dash = false
      delete f.hitAt
      burst(f.x, -12, 24, gold)
    }
    note(410, 0.4, 0.09, 32)
  } else if (verb === 'backdrive') {
    p.reverse = beat * 12
    note(80, 0.4, 0.08, 480)
  } else {
    p.press = { x: 965, t: 0, startTime: musicTime, duration: landing(0.68), retract: 0 }
    note(95, 0.42, 0.07, 510)
  }
  syncRush()
  return true
}
function stepMachinery(p, dt) {
  p.steam = Math.max(0, p.steam - dt)
  p.jam = Math.max(0, p.jam - dt)
  const speed = p.reverse > 0 ? 360 : p.jam ? 0 : -40 / secondsPerBeat()
  p.travel += speed * dt
  if (p.reverse > 0) {
    p.reverse = Math.max(0, p.reverse - dt)
    let stop = 1110
    for (const f of foes.filter(onBelt).sort((a, b) => b.x - a.x)) {
      if (f.x > 1110) continue
      if (f.windup > 0 || f.dash)
        combo('Return to sender', 'Reverse the belt under a charging boxer')
      f.windup = 0
      f.dash = false
      delete f.hitAt
      f.clamped = dt * 2
      if (f.x < stop && f.x + speed * dt >= stop) {
        burst(stop + 60, -22, 35, gold, 250)
        note(140, 0.14, 0.08, 43)
        shake = Math.max(shake, 4)
      }
      f.x = Math.min(stop, f.x + speed * dt)
      stop = f.x - 98
    }
  }
  const press = p.press
  if (!press) return
  if (press.t === 1) {
    press.retract += dt
    if (press.retract > 0.85) p.press = null
    return
  }
  press.t = travelProgress(press)
  const target = foes.filter(onBelt).sort((a, b) => a.x - b.x)[0]
  if (target) {
    const cluster = foes.filter((f) => onBelt(f) && f.x - target.x < 150)
    press.x = (target.x + Math.max(...cluster.map((f) => f.x))) / 2
  }
  if (press.t < 1) return
  const group = foes.filter((f) => onBelt(f) && Math.abs(f.x - press.x) < 150)
  shake = 15
  note(124, 0.37, 0.15, 26)
  burst(press.x, -40, 72, gold, 470)
  const volley = {}
  for (const f of group) {
    f.pressed = true
    f.guard = false
    strike(f, 4, gold, 55, true, volley)
  }
  if (group.length > 1) combo('Mass production', 'Pack two grounded machines under the piston')
  syncWard()
  syncRush()
}

// A pressure release pitched down through the same range as the hit samples.
function exhaustSound() {
  if (!audio || muted) return
  const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
  const data = buffer.getChannelData(0)
  let seed = 127
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = (seed / 2147483648 - 1) * Math.min(1, i / 630) * (1 - i / data.length) ** 2
  }
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain()
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1750, audio.currentTime)
  filter.frequency.exponentialRampToValueAtTime(380, audio.currentTime + 0.94)
  gain.gain.value = 0.18
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start()
}
