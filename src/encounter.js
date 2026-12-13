let moisture = 0,
  frozenNode = null,
  rain = false,
  weatherClock = 0,
  field = null,
  rushNode = null
function syncFrozen() {
  const target = foes.find((f) => f.frozen && f.slow > 0 && f.x <= 1450)
  if (target === frozenNode?.owner) return
  if (frozenNode) graph.remove(frozenNode)
  frozenNode = target ? graph.add('enemy', target.x, { owner: target, frozen: true }) : null
  refresh()
}
function syncWard() {
  if (ward && !ward.owner.guard && progress.perks.has('pitch'))
    ward.owner.slow = Math.max(4, ward.owner.slow)
  const target = foes.find((f) => f.guard && f.x <= 1450)
  if (ward?.owner === target) return
  if (ward) graph.remove(ward)
  ward = target ? graph.add('shield', target.x, { owner: target }) : null
  refresh()
}
function stripWard() {
  if (!ward) return
  const f = ward.owner
  f.guard = false
  f.slow = 2
  accent(f.x, -90, cyan, false)
  syncWard()
}
function clearOrb() {
  if (orb) graph.remove(orb)
  orb = null
  orbTimer = 5
  refresh()
}
function hurtPlayer() {
  if (progress.safe > 0) return
  if (crystalWard) {
    crystalWard = false
    impact(178, -85, cyan, false)
    float(230, -190, 'Blocked!', cyan)
    note(690, 0.4, 0.06, 1100)
    return
  }
  heroKick = 54
  const world = stages[level].world || 1
  if (!unlimitedHearts) {
    progress.safe = progress.legacy.has('sustain') ? 3.5 : 2.5
    if (life === 1 && progress.perks.has('encore') && !progress.rescued.has(world)) {
      progress.rescued.add(world)
      float(178, -214, 'Encore!', gold)
    } else {
      life--
      if (life === 1 && typeof reactTo === 'function') reactTo('lastLife')
    }
  }
  hurt = 0.45
  shake = 12
  chain = 0
  note(160, 0.35, 0.15, 36)
  refresh()
  if (!life) modal('lost')
}
function syncRush() {
  const target = foes.find((f) => f.windup > 0 || f.dash)
  if (target === rushNode?.owner) return
  if (rushNode) graph.remove(rushNode)
  rushNode = target ? graph.add('rush', target.x, { owner: target }) : null
  refresh()
}
function reverseRush() {
  const f = rushNode.owner
  f.dash = false
  f.windup = 0
  f.reversed = true
  float(f.x, -170, 'Turnabout!', gold)
  note(140, 0.33, 0.13, 880)
  syncRush()
}
function gusting() {
  return !!stages[level].gusts && !rain
}
function setWeather(wet) {
  if (progress.plant) return
  if (wet) {
    if (rain || !moisture) return
    moisture--
  }
  rain = wet
  weatherClock = 0
  if (rain && graph.select('burning').length) steam()
  if (rain && graph.select('vines').length) waterVines()
  if (field) graph.remove(field)
  field = graph.add(wet ? 'rain' : 'sun', 720, { dry: !wet && !moisture })
  refresh()
}
function waterVines() {
  let watered = false
  for (const f of foes) {
    if (!(f.root > 0)) continue
    f.root += 3
    burst(f.x, -32, 23, '#94ec69', 155)
    watered = true
  }
  if (watered) {
    combo('Overgrowth', 'Water living vines with rain')
    float(690, -163, 'Overgrowth · +3s', '#adff85')
  }
}
function steam() {
  for (const f of foes)
    if (f.x < 1550) {
      f.slow = 4
      f.windup = 0
      f.dash = false
      burst(f.x, -65, 46, '#dbffff')
    }
  float(700, -225, 'Steam veil', cyan)
}
function advanceThreats(dt) {
  const enemyDt = dt * enemySpeed
  const elder = foes.find((f) => f.boss)
  if (elder?.eclipse > 0) {
    elder.eclipse -= enemyDt
    if (elder.eclipse <= 0) {
      effects.push({ bolt: true, x: 178, age: 0, life: 0.45 })
      shake = 18
      hurtPlayer()
      if (!life) return
    }
  }
  weatherClock += dt
  if (rain && weatherClock > (progress.perks.has('weather') ? 12 : 8)) setWeather(false)
  beat -= dt
  if (beat <= 0) {
    beat = secondsPerBeat()
    if (track.paused) {
      note(95, 0.16, 0.048, 36)
      note(54, 0.24, 0.032, 38, 0.16)
    }
  }
  syncWard()
  if (ward) ward.x = ward.owner.x
  const caster = foes.find(
    (f) =>
      !f.flurry &&
      !f.frozen &&
      !f.magnetized &&
      !(f.clamped > 0) &&
      (f.dynamo ||
        f.boss ||
        (f.role === 'drone' && f.wet <= 0) ||
        f.role === 'ghost' ||
        f.role === 'hex') &&
      f.x < 1430
  )
  if (orb) {
    orb.t = travelProgress(orb)
    orb.x = orb.origin + (235 - orb.origin) * orb.t
    if (orb.payload) {
      orb.age = orb.duration * orb.t
      const t = orb.t
      orb.y = orb.startY + (-88 - orb.startY) * t - 520 * t * (1 - t)
    } else
      orb.y = -215 + 25 * Math.sin(time * 5) + (orb.launchOffset || 0) * Math.max(0, 1 - orb.t * 6)
    if (orb.x <= 235) {
      clearOrb()
      hurtPlayer()
      if (!life) return
    }
  } else if (
    caster &&
    !caster.listening &&
    (orbTimer -= enemyDt * (progress.breath > 0 ? 0.35 : 1)) <= 0
  ) {
    caster.cast = 0.36
    const start = Math.max(260, caster.x + (caster.dynamo ? 62 : -48))
    if (caster.dynamo) burst(start, caster.y - 150, 24, '#ff5533')
    orb = graph.add('orb', start, {
      caster,
      y: caster.dynamo ? caster.y - 150 : -215,
      launchOffset: caster.dynamo ? caster.y + 65 : 0,
      origin: start,
      t: 0,
      startTime: musicTime,
      duration: landing(orbFlight(stages[level], caster)),
    })
    note(850, 0.65, 0.1, 148)
    refresh()
  }
  for (const f of foes) {
    if (f.flurry || f.waiting || f.magnetized) continue
    if (f.windResist > 0) f.windResist -= dt
    f.cast -= dt
    if (f.entering && f.x > 1270) {
      const travel = Math.min(f.x - 1270, enemyDt * 330)
      f.x -= travel
      f.stride += travel / 14
      continue
    }
    if (f.entering) f.entering = false
    if (f.undermined) {
      f.undermined = false
      f.guard = false
      f.slow = 4
      f.vy = -410
      f.y = -1
      burst(f.x, -15, 42, gold, 280)
      note(155, 0.3, 0.06, 45)
    }
    moveFoe(f, dt)
    f.flash -= dt
    f.slow -= dt
    if (f.leaking && f.dynamo) f.wet = 12
    else f.wet -= dt
    if (f.slow <= 0) f.frozen = false
    if (rain && !f.oil && f.x < 1500) f.wet = 3
    if (f.hp <= 0) continue
    if (f.clamped > 0) {
      f.clamped -= dt
      continue
    }
    if (!f.frozen && f.root <= 0) creatureStep(f, dt)
    if (f.root > 0) {
      f.root -= dt
      continue
    }
    if (f.reversed) {
      if (!f.collision) f.x += dt * 1140
      const victim = foes.includes(f.collision)
        ? f.collision
        : foes.find((v) => v !== f && v.x <= 1450 && v.x >= f.x - 35 && v.x < f.x + 110)
      if (victim && !contact(f)) {
        f.collision = victim
        continue
      }
      if (!victim && f.collision) {
        f.collision = null
        delete f.hitAt
      }
      if (victim || f.x >= 1320) {
        f.reversed = false
        f.collision = null
        f.rushed = true
        if (victim) {
          // A fresh pairing gets the full hit. Reversing the same pair still breaks wards.
          const damage = f.lastCollision === victim && victim.lastCollision === f ? 1 : 2
          f.lastCollision = victim
          victim.lastCollision = f
          strike(f, damage, gold, 12, true)
          victim.guard = false
          victim.slow = 2
          strike(victim, damage, gold, 85, true)
          float(victim.x, -200, 'Collision!')
        } else f.slow = 1
      }
      continue
    }
    if (f.stumble > 0) {
      f.stumble -= dt
      continue
    }
    f.plant = Math.max(0, (f.plant || 0) - dt)
    if (f.frozen || f.recoil > 20 || f.cast > 0 || (f.brace && f.plant > 0)) continue
    const step = enemyDt * (f.slow > 0 ? 0.23 : progress.breath > 0 ? 0.35 : 1)
    if (f.windup > 0) {
      f.windup -= step
      if (f.windup <= 0) f.dash = true
    } else if (
      !f.dash &&
      !f.guard &&
      !f.boss &&
      !species[f.role] &&
      !visitors[f.role] &&
      !machineSize[f.role] &&
      f.role !== 'hex' &&
      !stages[level].quiet &&
      f.x < (stages[level].rushAt ?? 1030) &&
      f.x > 570 &&
      !f.rushed
    ) {
      f.windup = f.windupLength ?? 2.65
      f.rushed = true
      note(120, 0.5, 0.08, 320)
    } else {
      const travel = step * (f.dash ? dashSpeed : f.speed)
      f.x -= travel
      f.stride += travel / (f.boss ? 23 : 14)
    }
    if (f.x < (f.boss ? 335 : 275)) {
      f.x = f.boss ? 334 : 274
      if (!contact(f)) continue
      f.dash = false
      f.rushed = false
      shove(f, 465)
      f.vy = -540
      f.y = -1
      hurtPlayer()
      if (!life) return
    }
  }
  foes = foes.filter((f) => f.hp > 0)
  if (!foes.some((f) => f.root > 0) && graph.index.get('vines')?.size) {
    for (const node of graph.select('vines')) graph.remove(node)
    refresh()
  }
  syncRush()
  syncWard()
  syncParts()
}
function paintClearing(ground) {
  // The distant vista pans within a single painting. Crossfade at the grove.
  const blend =
    level >= stageIndex.mooncap
      ? 1
      : level === stageIndex.mooncap - 1 && phase === 'walking'
        ? transition
        : 0
  function layer(img, seam) {
    if (!img.naturalWidth) return
    const pan = 126 + 108 * Math.sin(distance / 1130 - 0.9)
    ctx.drawImage(img, 0, 0, 1942, seam, -pan, -10, 1692, ground + 12)
    const d = distance + 14,
      first = Math.floor(d / 1692)
    for (let i = first; i <= first + 1; i++) {
      ctx.save()
      ctx.translate(i * 1692 - d + (i % 2 ? 1692 : 0), 0)
      ctx.scale(i % 2 ? -1 : 1, 1)
      ctx.drawImage(img, 0, seam - 1, 1942, 810 - seam, 0, ground - 1, 1693, H - ground + 14)
      ctx.restore()
    }
  }
  if (blend < 1) layer(images.wood, 612)
  if (blend > 0) {
    ctx.globalAlpha = blend
    layer(images.dusk, 589)
    ctx.globalAlpha = 1
  }
  forestBand(ground, blend)
}
function paintForest(ground) {
  const stage = stages[level]
  if (stage.realm == null) paintClearing(ground)
  else drawRealm(stage.realm, ground)
  if (stage.world === 2) return
  if (gusting()) {
    for (let i = 0; i < 38; i++) {
      const x = ((i * 363 + time * (520 + (i % 6) * 41)) % 1510) - 40
      const y = ground - 65 - ((i * 83) % (ground * 0.62)) + Math.sin(time * 5 + i) * 19
      leafOval(x, y, 11, 3, 0.28 * Math.cos(time * 5 + i), i % 2 ? '#eea34d' : '#ebd873')
    }
  }
  if (rain) {
    ctx.fillStyle = '#13224a73'
    ctx.fillRect(-10, -10, 1460, H + 20)
    ctx.strokeStyle = '#c2fbff8a'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (let i = 0; i < 270; i++) {
      const y = (i * 321 + time * 1030) % (ground + 35),
        x = (i * 447.3 + 1500 - y * 0.32) % 1500
      ctx.moveTo(x, y)
      ctx.lineTo(x - 7, y + 24)
    }
    ctx.stroke()
    // Little splashes read against bright sky and dark ground alike.
    ctx.beginPath()
    for (let i = 0; i < 56; i++) {
      const cycle = time * 3 + i * 0.37
      const t = cycle - Math.floor(cycle)
      if (t > 0.55) continue
      const x = (i * 183.7 + Math.floor(cycle) * 73) % 1450
      const y = ground + 3 + (i % 9)
      const rise = 76 * t * (0.55 - t)
      ctx.moveTo(x - 12 * t, y - rise)
      ctx.lineTo(x - 6 * t, y)
      ctx.lineTo(x + 6 * t, y)
      ctx.lineTo(x + 12 * t, y - rise)
    }
    ctx.stroke()
  }
}
function paintThreat(f, w) {
  const x = f.x
  if (f.guard) {
    ctx.save()
    ctx.translate(x, -w * 0.46)
    if (f.boss) ctx.scale(0.85, 0.78)
    ctx.strokeStyle = '#adffff'
    ctx.lineWidth = 4
    ctx.fillStyle = '#155be944'
    ctx.shadowColor = '#167cff'
    ctx.shadowBlur = 14
    ctx.beginPath()
    for (let i = 0; i < 6; i++)
      ctx.lineTo(Math.sin((i * Math.PI) / 3) * w * 0.77, Math.cos((i * Math.PI) / 3) * w * 0.72)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  if (f.windup > 0 || f.dash) {
    ctx.fillStyle = '#ff153755'
    ctx.fillRect(190, -17, x - 190, 17)
    ctx.fillStyle = '#ff2848'
    ctx.fillRect(
      190,
      -7,
      (x - 190) *
        (1 -
          Math.max(0, f.windup) /
            (f.windupLength ?? (f.role === 'bot' || f.role === 'mole' ? 3.5 : 2.65))),
      7
    )
    if (progress.plant) {
      ctx.fillStyle = '#ffddd3'
      for (let i = 0; i < 3; i++) {
        const dx = x - 96 - i * 18
        ctx.beginPath()
        ctx.moveTo(dx, -57)
        ctx.lineTo(dx - 13, -45)
        ctx.lineTo(dx, -33)
        ctx.strokeStyle = '#60172b'
        ctx.lineWidth = 10
        ctx.stroke()
        ctx.strokeStyle = '#ffdbbf'
        ctx.lineWidth = 4
        ctx.stroke()
      }
    } else glow(x, -70, 124, '#ff1647')
    badge(x, -w - 42, '!', true)
  }
  if (f.oil || f.wet > 0) {
    ctx.fillStyle = f.oil ? '#40263e' : '#55ddff'
    ctx.strokeStyle = f.oil ? '#ffbf57' : '#0b4673'
    ctx.lineWidth = 2
    for (let j = 0; j < 3; j++) {
      const y = -w * 0.7 + ((time * 75 + j * 33) % 65),
        a = x - 32 + j * 27
      ctx.beginPath()
      ctx.moveTo(a, y - 14)
      ctx.quadraticCurveTo(a - 13, y + 4, a, y + 4)
      ctx.quadraticCurveTo(a + 13, y + 4, a, y - 14)
      ctx.fill()
      ctx.stroke()
    }
  }
}
function paintOrb() {
  if (!orb) return
  const { x, y } = orb
  if (orb.payload) {
    glow(x, y, 105, '#ff4244')
    if (orb.payload === 'wood') item({ noun: 'wood', x, lift: -y - 13 }, 0)
    else if (['fire', 'burner'].includes(orb.payload)) flames(x, y, 120)
    else sprite(orb.payload, x, y + orb.size / 2, orb.size, -orb.age * 6)
    return
  }
  glow(x, y, 105, '#880032')
  sigil(x, y, 44, time * 3)
  glow(x, y, 46, '#ff005b')
  glow(x, y, 20, '#ffffff')
  trail(x, y, '#ff246b', false)
}

function paintIce(w, x) {
  ctx.save()
  ctx.translate(x, 0)
  ctx.scale(w, w)
  ctx.lineWidth = 0.014
  ctx.strokeStyle = '#cfffff'
  for (const [base, height, tilt] of [
    [-0.31, 0.76, -0.22],
    [0.26, 0.91, 0.2],
    [0, 0.66, 0.08],
  ]) {
    ctx.fillStyle = '#74eaff75'
    ctx.beginPath()
    ctx.moveTo(base - 0.19, 0)
    ctx.lineTo(base + tilt - 0.16, -height * 0.7)
    ctx.lineTo(base + tilt, -height)
    ctx.lineTo(base + tilt + 0.18, -height * 0.7)
    ctx.lineTo(base + 0.19, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(base + tilt, -height)
    ctx.lineTo(base, -0.25)
    ctx.lineTo(base + 0.19, 0)
    ctx.stroke()
  }
  ctx.restore()
}
