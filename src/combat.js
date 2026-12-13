// The browser and simulator share this clock for action resolution and wave progression.
const blastRadius = 330
function inBlast(f, x) {
  return !f.waiting && f.hp > 0 && f.x <= 1450 && Math.hypot(f.x - x, f.y) <= blastRadius
}
function advanceFuses() {
  for (const barrel of graph.select('burning')) {
    const fuse = barrel.fuse
    if (!fuse) continue
    fuse.t = travelProgress(fuse)
    if (fuse.t < 1) continue
    const { x } = barrel
    graph.remove(barrel)
    graph.add('ash', x)
    impact(x, -42, '#ff8523', true)
    note(130, 0.4, 0.09, 32)
    shake = Math.max(shake, 10)
    // Resolve immediately through the ordinary fire, armor and hit rules.
    // A missed blast never queues up against the next group.
    const locked = foes.find((f) => inBlast(f, x))
    if (locked)
      shots.push({
        verb: 'detonate',
        x,
        locked,
        area: true,
        damage: barrel.big ? 5 : 3,
        color: '#ff8523',
        element: 'fire',
        t: 1,
        startTime: musicTime,
        duration: 1,
      })
    refresh()
  }
}
function shotTarget(s) {
  if (s.locked) return s.locked
  if (s.verb === 'lightning') return foes.find((f) => f.boss && f.x <= 1450) || foes[0]
  return foes[0]
}
function tick(dt) {
  for (const d of departures) d.age += dt
  if (departures.length) departures = departures.filter((d) => d.age < 1)
  advanceMusic(dt)
  if (phase === 'playing' && life) advanceStrikes()
  if (accents.length) playAccents()
  if (freeze > 0) {
    freeze -= dt
    return
  }
  updateEffects(dt)
  time += dt
  shake = Math.max(0, shake - dt * 42)
  hurt = Math.max(0, hurt - dt)
  castFlash = Math.max(0, castFlash - dt)
  for (const p of dust) {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 480 * dt
    p.ttl -= dt
  }
  if (dust.length) dust = dust.filter((p) => p.ttl > 0)
  for (const l of labels) {
    l.ttl -= dt
    l.y -= dt * 65
  }
  if (labels.length) labels = labels.filter((l) => l.ttl > 0)
  if (progress.finale) stepFinale(dt)
  moveCamera(dt)
  if (phase === 'curtain') {
    if (!progress.finale) completeForest()
    return
  }
  if (phase === 'won') {
    transition += dt
    if (transition >= 1.5) modal('won')
    return
  }
  if (phase === 'intro') {
    if (transition >= 1) {
      phase = 'playing'
      transition = 0
      burst(178, -6, 35, '#ffd989', 185)
      effects.push({ ring: true, x: 178, y: -6, color: cyan, size: 84, age: 0, life: 0.36 })
      note(154, 0.2, 0.11, 49)
      if (queued) {
        queued = false
        cast()
      }
      refresh()
    }
    return
  }
  if (phase === 'walking') {
    if (transition >= 1) {
      transition = 0
      level++
      phase = 'playing'
      if (stages[level].world !== stages[level - 1].world) life = 5
      else if (level % 2 === 0) life = Math.min(5, life + 1)
      loadWave(carryData(graph.select('held')[0]))
      if (stages[level].entrance) {
        burst(178, -5, 50, gold, 285)
        note(174, 0.3, 0.1, 65)
        shake = 7
      }
      tell(stages[level].name)
      if (queued) {
        queued = false
        cast()
      }
    }
    return
  }
  if (phase !== 'playing') return
  if (progress.sparks < 2) {
    const wasEmpty = progress.sparks < 1
    progress.sparks = Math.min(2, progress.sparks + dt / sparkSeconds)
    if (wasEmpty && progress.sparks >= 1) {
      syncInk()
      if ($('notice').textContent === 'Spark spent · recharging') tell('')
    }
  }
  progress.safe = Math.max(0, progress.safe - dt)
  progress.breath = Math.max(0, progress.breath - dt)
  stepOpening(dt)
  if (progress.plant) stepMachinery(progress.plant, dt)
  if (foes.length) advanceThreats(dt)
  if (!life) return
  syncFrozen()
  advanceFuses()
  foes.sort((a, b) => a.x - b.x)
  for (const s of shots) {
    if (s.locked && !foes.includes(s.locked)) {
      s.t = 1
      continue
    }
    if (!s.locked && foes.length && foes[0].x > 1450) {
      s.waiting = true
      continue
    }
    if (s.waiting) {
      s.waiting = false
      s.startTime = musicTime
      s.t = 0
      s.duration = landing(s.flight?.[0] ?? 0.425)
    }
    s.t = travelProgress(s)
    if (s.t < 1 || !foes.length) continue
    const front = shotTarget(s)
    const hitY = front.y - (front.boss ? 105 : 64)
    if (s.verb === 'throw' && front.brace && !(front.guard && catalog.has(s.sprite, 'heavy'))) {
      front.cast = 0.34
      tell(orb ? 'Guarded' : 'Counter window')
      if (!orb) {
        orb = graph.add('orb', front.x, {
          y: hitY,
          origin: front.x,
          startY: hitY,
          caster: front,
          payload: s.sprite,
          size: s.size,
          duration: landing(2.85 / enemySpeed),
          startTime: musicTime,
          t: 0,
          age: 0,
        })
        refresh()
      }
      float(front.x, -190, orb?.age === 0 ? 'Returned!' : 'Guarded', gold)
      burst(front.x, hitY, 45, gold)
      note(885, 0.21, 0.08, 390)
      shake = 5
      continue
    }
    if (s.verb === 'throw' && s.element === 'fire' && !['fire', 'burner'].includes(s.sprite)) {
      graph.add('ash', front.x)
      refresh()
    }
    const heavy = s.area || s.big || s.heart
    let connected = false
    for (const f of foes) {
      if (f !== front && (!s.area || f.x > 1450)) continue
      if (s.verb === 'detonate' && !inBlast(f, s.x)) continue
      if (f === front && f.guard && s.verb === 'throw' && catalog.has(s.sprite, 'heavy')) {
        f.guard = false
        f.slow = 2
        shove(f, f.boss ? 60 : (s.flight?.[2] ?? 100))
        burst(f.x, -90, 70, cyan)
        float(f.x, -170, 'Ward broken', cyan)
        if (!s.big) continue
        combo('Siegebreaker', 'Throw a heavy object at a shield')
      }
      let damage = s.damage
      if (s.verb === 'shatter' && f !== front) {
        if (Math.abs(f.x - front.x) > 330) continue
        damage = 2
      }
      if (s.element === 'crystal') effects.push({ bolt: true, x: f.x, life: 0.32, age: 0 })
      if (s.verb === 'lightning') {
        if (f !== front && !(f.wet > 0)) continue
        if (f.wet > 0 || f.boss) {
          combo('Stormcall', 'Rain → lightning')
          damage += 3
          f.wet = 0
        } else damage = 1
        effects.push({ bolt: true, x: f.x, life: 0.32, age: 0 })
        if (f.guard) {
          float(f.x, -165, 'Grounded', cyan)
          continue
        }
      }
      if (s.verb === 'burn' && !s.brushfire && f.guard && !f.oil) {
        if (f === front) float(f.x, -168, 'Deflected', '#9affff')
        continue
      }
      const damped = s.element === 'fire' && !f.oil && (rain || f.wet > 0)
      if (s.element === 'fire') {
        if (f !== front && s.verb === 'burn' && !s.brushfire && !f.oil) {
          if (!s.tailwind || f.x < front.x || f.x - front.x > 460) continue
          combo('Fire weather', 'Cast flame downwind into a pack')
        }
      }
      const reaction = s.element && catalog.reaction(s.element, f)
      if (reaction) {
        damage += reaction.bonus
        if (reaction.consume) f[reaction.consume] = false
        if (reaction.combo) {
          combo(...reaction.combo)
          float(f.x, -215, reaction.combo[0] + '!')
        }
      } else if (damped) {
        f.slow = Math.max(f.slow, 3)
        f.windup = 0
        f.dash = false
        delete f.hitAt
        burst(f.x, f.y - 65, 32, '#dbffff', 205)
        if (f === front) float(f.x, f.y - 145, 'Doused · steam', cyan)
      }
      if (f.frozen && f.slow > 0) {
        if (s.verb === 'shatter' && f.iceFrom === 'rain')
          combo('Deep frost', 'Rain → freeze → shatter enemy')
        damage += 4
        f.frozen = false
        burst(f.x, -85, 64, cyan)
      }
      if (f.dynamo && f.wet > 0 && s.verb === 'reflect') disableSystem(f, 'dynamo')
      if (f.guard && ['throw', 'spark', 'break', 'reflect'].includes(s.verb)) {
        float(f.x, -168, 'Deflected', '#9affff')
        burst(f.x - 80, -80, 20, cyan)
        continue
      }
      if (f === front) {
        if (progress.perks.has('variety') && !progress.verbs.has(s.verb) && s.verb !== 'reflect') {
          progress.verbs.add(s.verb)
          damage++
          float(f.x, f.y - 205, '✦ +1', gold)
        }
      }
      if (species[f.role]) {
        damage = creatureDamage(f, s, damage)
        if (!damage) continue
      }
      if (f.guard && damage > 1) {
        f.guard = false
        burst(f.x, -120, 70, cyan)
      }
      if (f.boss) {
        if (s.heart && f === front && !f.guard) {
          damage += 8
          f.slow = 3
          combo('Heartbreaker', 'Strip the ward → aim at the heart')
          s.color = '#ff496a'
          float(f.x, -183, 'Heart pierced!', '#ffb9ab')
        }
      }
      if (damped) {
        damage = 1
        f.wet = 0
      }
      connected = true
      strike(
        f,
        damage,
        damped ? cyan : s.color,
        s.verb === 'spark' ? 12 : f.boss ? 27 : (s.flight?.[2] ?? 78),
        heavy,
        s
      )
    }
    if (!heavy || !connected) {
      impact(front.x, hitY, s.color, false)
      shake = 7
      note(170, 0.35, 0.16, 32)
    }
    foes = foes.filter((f) => f.hp > 0)
    syncWard()
    syncRush()
    syncFrozen()
    syncParts()
    if (s.verb === 'throw' && lastVerb === 'throw' && foes.length) {
      for (const f of foes) {
        f.brace = true
        f.plant = 0.44
      }
      tell('They’re bracing for another throw')
    }
  }
  shots = shots.filter((s) => s.t < 1)
  if (!foes.length && progress.plant?.printing) {
    if (orb) clearOrb()
    shots = []
    return
  }
  if (!foes.length && progress.reserve.length) {
    if (stages[level].floors && !nextLanding(progress.plant, dt)) return
    // Bolts aimed at the guard cannot hit a speaker who hasn't entered yet.
    shots = []
    const next = progress.reserve.shift()
    next.entering = true
    next.silent = progress.reserve.length > 0
    foes.push(next)
    resetHeckles()
    syncWard()
    syncParts()
    refresh()
    return
  }
  if (!foes.length) {
    clearOrb()
    chime()
    if (level === waves.length - 1) {
      phase = 'won'
      transition = 0
      input.value = ''
      syncInk()
      for (const x of [420, 720, 1020]) {
        effects.push({ bolt: true, x, age: 0, life: 0.36 })
        effects.push({ ring: true, x, y: -182, color: gold, size: 425, age: 0, life: 1.35 })
        burst(x, -185, 88, gold, 630)
      }
    } else {
      depart = camera
      phase = level === stageIndex.elder ? 'curtain' : 'walking'
      setSpellCurtain(phase === 'curtain')
      input.value = ''
      selected.clear()
      refresh()
      if (phase === 'curtain') {
        tell('')
        if (!progress.finale) completeForest()
      } else announceCrossing()
    }
  }
}
