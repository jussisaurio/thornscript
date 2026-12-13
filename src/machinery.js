// Each control has one charge per room. The belt and its gears share a drive.
function installMachinery(stage) {
  progress.plant = null
  if (!stage.controls) return
  graph.add('factory', 0)
  progress.plant = {
    age: 0,
    fan: 0,
    arc: 0,
    realm: stage.realm,
    reverse: 0,
    jam: 0,
    steam: 0,
    travel: 0,
    press: null,
  }
  for (const name of stage.controls)
    graph.add(name, { belt: 1100, valve: 405, magnet: 725, fan: 420, coil: 640, piston: 965 }[name])
}
const onLine = (f) => f.hp > 0 && f.x <= 1450 && !f.flurry && !f.reversed
const onBelt = (f) => onLine(f) && (f.role !== 'drone' || f.wet > 0 || f.clamped > 0)
function useMachine(verb, o) {
  const p = progress.plant
  if (!p || !['backdrive', 'jam', 'vent', 'slam', 'arc', 'draft', 'magnetize'].includes(verb))
    return false
  graph.remove(o)
  const beat = secondsPerBeat()
  if (verb === 'magnetize') {
    const group = foes.filter(onLine)
    p.lift = { t: 0, startTime: musicTime, duration: landing(1.05), group }
    for (const f of group) {
      f.windup = 0
      f.dash = false
      f.rushed = f.magnetized = true
      delete f.hitAt
    }
    note(110, 0.85, 0.075, 650)
  } else if (verb === 'draft') {
    p.fan = 8
    exhaustSound()
  } else if (verb === 'arc') {
    const line = foes.filter(onLine).sort((a, b) => a.x - b.x)
    const wet = line.filter((f) => f.wet > 0)
    p.arc = 0.58
    const volley = {}
    p.arcs = (wet.length ? wet : line.slice(0, 1)).map((f) => {
      if (wet.length) f.guard = false
      strike(f, wet.length ? 5 : 1, cyan, 50, true, volley)
      return [f.x, f.y - 80]
    })
    if (wet.length) combo('Live wire', 'Power a coil while the line is wet')
    syncWard()
    note(730, 0.24, 0.07, 60)
  } else if (verb === 'vent') {
    ventSteam(foes.filter(onLine), true)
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
  stepOverhead(p, dt)
  p.steam = Math.max(0, p.steam - dt)
  p.jam = Math.max(0, p.jam - dt)
  const speed = p.reverse > 0 ? 360 : p.jam ? 0 : -40 / secondsPerBeat()
  p.travel += speed * dt
  if (level === stageIndex.ironworks) {
    for (const o of graph.select('scrap')) {
      if (!o.held && !o.falling) o.x = Math.min(1110, Math.max(284, o.x + speed * dt))
    }
  }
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

function ventSteam(targets, player) {
  progress.plant.steam = 1.6
  exhaustSound()
  for (const f of targets) {
    if (f.oil) continue
    f.wet = progress.perks.has('weather') ? 12 : 8
    f.slow = Math.max(f.slow, 3)
    if (f.role === 'drone') {
      f.cast = 0
      if (player) combo('Forced landing', 'Open a steam valve beneath a drone')
    }
  }
}

function stepOverhead(p, dt) {
  p.age += dt
  p.arc = Math.max(0, p.arc - dt)
  if (p.lift) {
    const lift = p.lift
    lift.t = travelProgress(lift)
    const volley = {}
    for (const [i, f] of lift.group.entries()) {
      if (!f.magnetized || !foes.includes(f) || f.flurry) {
        f.magnetized = false
        continue
      }
      const x = 725 + (i - (lift.group.length - 1) / 2) * 96
      f.x += (x - f.x) * (1 - Math.exp(-dt * 8))
      f.y = -145 * Math.min(1, lift.t * 3, (1 - lift.t) * 5)
      if (lift.t >= 1) {
        f.magnetized = false
        f.clamped = 6
        f.vy = 0
        strike(f, lift.group.length > 1 ? 3 : 4, gold, 0, true, volley)
        burst(f.x, -15, 28, gold)
      }
    }
    if (lift.t >= 1) {
      if (lift.group.length > 1) combo('Scrap heap', 'Drag two machines together with the magnet')
      p.lift = null
    }
  }
  if (p.fan > 0) {
    p.fan = Math.max(0, p.fan - dt)
    for (const f of foes.filter(onLine)) {
      if (f.role === 'drone' && f.wet <= 0 && !f.clamped && !f.magnetized && f.x < 1310)
        f.x = Math.min(1310, f.x + dt * 110)
    }
    if (orb?.caster?.role === 'drone' && !orb.payload) {
      p.returning = {
        caster: orb.caster,
        x: orb.x,
        y: orb.y,
        t: 0,
        startTime: musicTime,
        duration: landing(0.55),
      }
      clearOrb()
    }
  }
  const shot = p.returning
  if (!shot) return
  shot.t = travelProgress(shot)
  if (shot.t >= 1) {
    if (foes.includes(shot.caster)) {
      strike(shot.caster, 4, cyan, 65, true)
      combo('Blowback', 'Reverse the fan against a drone shot')
    }
    p.returning = null
  }
}
