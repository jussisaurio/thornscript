// Each control has one charge per room. The belt and its gears share a drive.
function installMachinery(stage) {
  progress.plant = null
  if (!stage.controls) return
  graph.add('factory', 0)
  progress.plant = {
    age: 0,
    floor: 0,
    controls: stage.controls,
    printing: stage.controls.includes('assembly'),
    cycle: 0,
    produced: 0,
    fan: 0,
    arc: 0,
    realm: stage.realm,
    reverse: 0,
    jam: 0,
    steam: 0,
    travel: 0,
    press: null,
  }
  if (progress.plant.printing) graph.add('cable', 1045)
  connectControls(progress.plant, stage)
}
function connectControls(p, stage) {
  p.shared = stage.shared || (stage.floors && p.floor === stage.floors.length - 1)
  for (const name of p.controls)
    graph.add(
      name,
      {
        belt: 1100,
        valve: 405,
        magnet: 725,
        fan: 420,
        coil: 640,
        piston: 965,
        assembly: 1210,
        radio: 535,
      }[name],
      { hydraulic: !!stage.hydraulic, shared: !!p.shared }
    )
}
function nextLanding(p, dt) {
  if (!p.ascent) {
    clearOrb()
    shots = []
    for (const name of p.controls) for (const node of graph.select(name)) graph.remove(node)
    p.controls = []
    p.fan = p.steam = 0
    p.press = p.returning = null
    note(80, 0.75, 0.05, 285)
    refresh()
  }
  p.ascent = (p.ascent || 0) + dt / (secondsPerBeat() * 4)
  if (p.ascent < 1) return false
  p.ascent = 0
  p.controls = stages[level].floors[++p.floor]
  connectControls(p, stages[level])
  note(330, 0.22, 0.07, 660)
  burst(1250, -20, 32, gold)
  return true
}
function disconnect(p) {
  const feed = graph.select('cable')[0]
  if (!feed) return
  graph.remove(feed)
  p.blocked = 0
  burst(1045, -345, 32, cyan)
  note(395, 0.4, 0.06, 58)
  tell('Hatch exposed')
}
function disableSystem(f, part) {
  if (!f[part]) return
  f[part] = false
  f.guard = false
  const drive = part === 'rotor'
  for (const name of drive ? ['rotor'] : ['coolant', 'dynamo'])
    for (const node of graph.select(name)) graph.remove(node)
  if (drive) f.speed *= 0.46
  else if (orb?.caster === f) clearOrb()
  f.slow = Math.max(2, f.slow)
  const x = f.x + (drive ? -66 : 62),
    y = f.y - (drive ? 68 : 150)
  graph.add('scrap', drive ? 445 : 640, { wreck: true, falling: true, lift: 140 })
  burst(x, y, 48, drive ? gold : cyan)
  accent(x, y, drive ? gold : cyan, true)
  combo(
    drive ? 'Stripped gears' : 'Blackout',
    drive ? 'Stall the royal drive' : 'Run current through the wet dynamo'
  )
  float(
    f.x,
    -252,
    !f.rotor && !f.dynamo ? 'Armor offline' : drive ? 'Drive seized' : 'Dynamo shorted',
    gold
  )
  syncWard()
  refresh()
}
function shutdown(p, collision = false) {
  const hatch = graph.select('assembly')[0]
  if (!hatch) return
  if (graph.select('cable').length) {
    disconnect(p)
    if (!collision) {
      refresh()
      return
    }
  }
  graph.remove(hatch)
  p.printing = false
  reactTo('shutdown')
  shake = 13
  burst(1210, -300, 88, gold, 450)
  note(220, 0.6, 0.1, 34)
  combo(
    collision ? 'Special delivery' : 'End of the line',
    collision
      ? 'Drop a machine into the active printer'
      : 'Destroy an assembly before it prints again'
  )
  refresh()
}
function hackTarget(droneOnly = false) {
  return foes.find(
    (f) =>
      onLine(f) &&
      (!droneOnly || f.role === 'drone') &&
      !f.magnetized &&
      !f.entering &&
      ['bot', 'drone'].includes(f.role)
  )
}
function runProduction(p, dt) {
  if (p.projectile) {
    p.projectile.t = travelProgress(p.projectile)
    if (p.projectile.t >= 1) {
      shutdown(p)
      p.projectile = null
    }
  }
  if (p.printing) {
    // Backpressure caps the live population, even if the player stops typing.
    p.cycle = Math.min(1, p.cycle + dt / (16 * secondsPerBeat()))
    if (p.cycle >= 1 && foes.length < 3 && !foes.some((f) => Math.abs(f.x - 1210) < 100)) {
      const fresh = makeFoe([1210, 2, 58, 'bot'])
      Object.assign(fresh, { y: -240, printed: true, rushed: true, silent: true })
      foes.push(fresh)
      p.cycle = 0
      p.produced++
      burst(1210, -240, 24, gold)
      note(155, 0.24, 0.055, 55)
      refresh()
    }
  }
  const ally = p.ally
  if (!ally) return
  ally.x += (350 - ally.x) * (1 - Math.exp(-dt * 5))
  ally.flash = Math.max(0, ally.flash - dt)
  if (ally.rounds <= 0) {
    if (!ally.flash) p.ally = null
    return
  }
  ally.wait -= dt
  const victim = foes.find(onLine)
  if (!victim || ally.wait > 0) return
  ally.wait = secondsPerBeat() * 4
  ally.rounds--
  ally.flash = 0.22
  ally.aim = [victim.x, victim.y - 70]
  strike(victim, 2, cyan, 36, true)
  note(410, 0.16, 0.045, 116)
}
const onLine = (f) => f.hp > 0 && f.x <= 1450 && !f.flurry && !f.reversed
const onBelt = (f) => onLine(f) && (f.role !== 'drone' || f.wet > 0 || f.clamped > 0)
function useMachine(verb, o) {
  const p = progress.plant
  if (!p) return false
  if (verb === 'disconnect') {
    disconnect(p)
    return true
  }
  if (verb === 'leak') {
    graph.remove(o)
    o.owner.oil = false
    o.owner.leaking = true
    o.owner.wet = 12
    exhaustSound()
    burst(o.owner.x, -150, 32, cyan)
    return true
  }
  if (verb === 'seize' || verb === 'short') {
    disableSystem(o.owner, verb === 'seize' ? 'rotor' : 'dynamo')
    strike(o.owner, 4, verb === 'seize' ? gold : cyan, 24, true)
    return true
  }
  if (verb === 'sabotage') {
    graph.remove(o)
    p.projectile = {
      x: o.x,
      y: -(o.lift || 0),
      noun: o.noun,
      t: 0,
      startTime: musicTime,
      duration: landing(0.55),
    }
    return true
  }
  if (verb === 'shutdown') {
    shutdown(p)
    return true
  }
  if (verb === 'weld') {
    graph.remove(o)
    crystalWard = true
    combo('Spot weld', 'Forge a ward from a fallen machine')
    burst(178, -75, 38, cyan)
    note(265, 0.35, 0.06, 670)
    return true
  }
  if (verb === 'hack' || verb === 'hackDrone') {
    const f = hackTarget(verb === 'hackDrone')
    graph.remove(o)
    if (orb?.caster === f) clearOrb()
    foes.splice(foes.indexOf(f), 1)
    p.ally = { role: f.role, x: f.x, rounds: 3, flash: 0, wait: secondsPerBeat() * 2 }
    burst(f.x, f.y - 60, 40, cyan)
    syncRush()
    syncFrozen()
    combo('Pirate radio', 'Turn a hostile machine into a three-shot ally')
    return true
  }
  if (verb === 'seal') {
    graph.remove(o)
    p.pressurized = true
    p.sealedAt = p.age
    note(110, 0.7, 0.07, 440)
    return true
  }
  if (!['backdrive', 'jam', 'vent', 'slam', 'arc', 'draft', 'magnetize'].includes(verb))
    return false
  graph.remove(o)
  if (o.shared) {
    for (const node of graph.select('shared')) graph.remove(node)
    p.branch = o.noun
    combo('Blown fuse', 'Spend the last fuse on one branch')
  }
  const beat = secondsPerBeat()
  if (verb === 'magnetize') {
    const group = foes.filter(onLine)
    const haul = p.controls.includes('assembly')
    p.lift = {
      t: 0,
      x: 725,
      haul,
      startTime: musicTime,
      duration: landing(haul ? 2.1 : 1.05),
      group,
    }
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
      if (wet.length && f.dynamo) disableSystem(f, 'dynamo')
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
      if (f.rotor) disableSystem(f, 'rotor')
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
  } else if (p.branch === 'piston' && !foes.some(onBelt)) {
    p.armed = true
    note(190, 0.32, 0.06, 330)
  } else startPress(p)
  syncRush()
  return true
}
function startPress(p) {
  p.armed = false
  p.press = {
    boosted: p.pressurized,
    x: 965,
    t: 0,
    startTime: musicTime,
    duration: landing(0.68),
    retract: 0,
  }
  p.pressurized = false
  note(95, 0.42, 0.07, 510)
}
function stepMachinery(p, dt) {
  if (p.blocked > 0) p.blocked -= dt
  stepOverhead(p, dt)
  runProduction(p, dt)
  if (p.armed && foes.some((f) => onBelt(f) && f.x < 1270)) {
    startPress(p)
    refresh()
  }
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
  const group = foes.filter(
    (f) => onBelt(f) && Math.abs(f.x - press.x) < (press.boosted ? 230 : 150)
  )
  if (press.boosted && group.length)
    combo('Water hammer', 'Seal the valve before slamming the press')
  shake = 15
  note(124, 0.37, 0.15, 26)
  burst(press.x, -40, 72, gold, 470)
  const volley = {}
  for (const f of group) {
    if (f.rotor) disableSystem(f, 'rotor')
    f.pressed = true
    f.guard = false
    strike(f, press.boosted ? 8 : p.branch === 'piston' ? 7 : 4, gold, 55, true, volley)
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
    if (lift.haul)
      lift.x =
        725 +
        485 * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (lift.t - 0.2) / 0.54))))
    const volley = {}
    for (const [i, f] of lift.group.entries()) {
      if (!f.magnetized || !foes.includes(f) || f.flurry) {
        f.magnetized = false
        continue
      }
      const x = lift.x + (i - (lift.group.length - 1) / 2) * 96
      f.x += (x - f.x) * (1 - Math.exp(-dt * 8))
      f.y = (lift.haul ? -210 : -145) * Math.min(1, lift.t * 3, (1 - lift.t) * 5)
      if (lift.haul && p.printing && lift.t >= 0.77) shutdown(p, true)
      if (lift.t >= 1) {
        f.magnetized = false
        f.clamped = 6
        f.vy = 0

        strike(f, lift.haul ? 6 : lift.group.length > 1 ? 3 : 4, gold, 0, true, volley)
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

// Shared by the input preview, cast validation and simulation policies.
// Checking a command must never trigger the machinery's feedback animation.
function machineBlock(action) {
  if (!progress.plant) return
  if (action.verb === 'shutdown' && graph.select('cable').length)
    return 'Shield powered · follow the cable'
  const king = foes.find((f) => f.role === 'king')
  if (action.verb === 'seize' && king?.guard) return 'The ward covers the rotor'
  if (action.verb === 'short' && !(king?.wet > 0)) return 'Dry winding · the charge won’t jump'
  if (action.aim === 'heart' && king)
    return king.rotor || king.dynamo
      ? 'No heart · trace the moving parts'
      : 'Armor offline · hit the chassis'
}
