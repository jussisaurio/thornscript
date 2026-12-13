// Validate the whole command before spending charges, then apply one spell.
function cast() {
  if (phase === 'curtain' || phase === 'won' || !input.value.trim()) return
  if (phase === 'walking' || phase === 'intro') {
    queued = true
    refresh()
    return
  }
  const exact = graph.resolve(input.value),
    fix = !exact && graph.repair(input.value)
  if (!exact && (!fix || !progress.mana)) {
    const { message: reason, unknown } = graph.failure(input.value)
    if (fix || unknown) {
      streak = 0
      lastRemark = 'typo'
      noticeCast(null, true)
    }
    tell(fix ? 'Typo Mana empty · Try again' : reason)
    showTyping()
    input.select()
    note(140, 0.18, 0.06, 65)
    return
  }
  const action = exact || fix
  const blocked = machineBlock(action)
  if (blocked) {
    if (action.verb === 'shutdown') progress.plant.blocked = 0.75
    tell(blocked)
    input.select()
    note(155, 0.2, 0.05, 60)
    return
  }
  const aim = action.aim || (action.verb === 'pour' ? 'nearest' : null)
  const locked = aim ? selectFoe(foes, aim) : action.target?.frozen ? action.target.owner : null
  if (aim && !locked) {
    tell(
      aim === 'heart' && foes.some((f) => f.boss && f.guard)
        ? 'A ward hides the pulse'
        : 'No matching target in sight'
    )
    input.select()
    note(140, 0.18, 0.06, 65)
    return
  }
  tell('')
  const friend = action.verb === 'feed' ? hungry(action) : null
  if (action.verb === 'feed' && !friend) {
    tell('No hungry creature in reach')
    input.select()
    return
  }
  if (['hack', 'hackDrone'].includes(action.verb) && !hackTarget(action.verb === 'hackDrone')) {
    tell('No free machine in signal range')
    input.select()
    return
  }
  if (usesSpark(action)) {
    if (progress.sparks < 1) {
      if (progress.zaps === 2) noticeCast(action, false)
      tell('Spark spent · recharging')
      input.select()
      note(145, 0.14, 0.044, 78)
      return
    }
    progress.sparks--
  }
  noticeCast(action, !!fix)
  const plainPush = action.verb === 'push' && !graph.select('burning').length
  const setup = plainPush || ['take', 'drop'].includes(action.verb)
  if (fix) {
    progress.mana--
    streak = 0
    tell('Typo Mana · Corrected to ' + fix.phrase)
  } else if (!setup) cleanCast()
  for (const key of learnedClues(action, orb, rushNode, foes, graph.select('burning').length))
    learned.add(key)
  discoveries.add(action.phrase)
  const { verb, target: o } = action
  if (verb === 'throw' && o?.noun === 'stone' && ++rocksThrown === 2) lastRemark = 'stone'
  const lead = input.value.trim().toLowerCase().split(/\s+/)[0]
  const flight =
    verb === 'throw'
      ? {
          toss: [0.32, 290, 54],
          lob: [0.59, 840, 78],
          hurl: [0.34, 380, 112],
          yeet: [0.28, 400, 185],
        }[lead]
      : null
  if (!setup) {
    chain = lastVerb && verb !== lastVerb ? Math.min(chain + 1, 3) : 0
    lastVerb = verb
  }
  if (!setup && verb !== 'throw') {
    for (const f of foes) f.brace = false
  }
  input.value = ''
  phase = 'playing'
  casts++
  castFlash = 0.35
  syncMusic()
  note(230, 0.32, 0.09, 810)
  applySpell(action, { aim, locked, friend, flight })
}

function applySpell({ verb, target: o, mods, source, hit }, { aim, locked, friend, flight }) {
  const [tipX, tipY] = gemPosition(10, 178 - heroKick, 0)
  burst(tipX, tipY, 26, '#72ffff')
  effects.push({ ring: true, x: tipX, y: tipY, color: cyan, size: 98, age: 0, life: 0.42 })
  const transform = (noun, attrs = {}) => {
    graph.remove(o)
    const keep = o.held && noun === o.noun && !attrs.burning
    graph.add(noun, o.held && !keep ? 312 : o.x, keep ? { ...attrs, held: true, lift: 110 } : attrs)
    burst(o.x, -40, 38, '#ffe19a')
  }
  const launch = (damage, color, area = false, sprite = null, big = false, element = null) => {
    const material = o && props.has(o.noun)
    const size = material ? propSize(o) : 0
    shots.push({
      x: material || o?.noun === 'orb' ? o.x : tipX,
      y: o?.noun === 'orb' ? orb.y : material ? -(o.lift || 0) - size * 0.48 : tipY,
      size,
      angle: o?.angle || 0,
      locked,
      startTime: musicTime,
      duration: landing(flight?.[0] ?? 0.425),
      heart: aim === 'heart',
      damage: damage + (['spark', 'reflect'].includes(verb) ? 0 : chain),
      color,
      area,
      sprite,
      big,
      t: 0,
      verb,
      element,
      flight,
    })
  }
  if (hit) {
    graph.remove(o)
    if (source && hit.consumeSource) graph.remove(source)
    launch(hit.damage, hit.color || cyan, hit.area, null, false, hit.element)
    refresh()
    return
  }
  if (useMachine(verb, o) || useRelic(verb, o, friend)) {
    refresh()
    return
  }
  if (o?.owner && parts[o.owner.role] === o.noun) {
    takePart(o)
    syncParts()
    refresh()
    return
  }
  switch (verb) {
    case 'eat':
      graph.remove(o)
      life = Math.min(5, life + 1)
      combo('Forest medicine', 'Harvest spores → eat seeds')
      float(215, -180, '+ ♥', '#caff80')
      break
    case 'rain':
      setWeather(true)
      float(720, -270, 'Downpour', cyan)
      break
    case 'clear':
      setWeather(false)
      float(720, -270, 'Sunbreak')
      break
    case 'freeze':
      if (o.noun === 'vines') {
        graph.remove(o)
        for (const f of foes)
          if (f.root > 0) {
            f.root = 0
            f.frozen = true
            f.iceFrom = 'vines'
            f.slow = 6
            burst(f.x, -60, 34, cyan)
          }
        combo('Winter garden', 'Grow seeds → freeze vines')
        break
      }
      if (o.noun === 'orb') {
        combo('Cold catch', 'Freeze an orb to recover a heavy projectile')
        graph.add(progress.plant ? 'scrap' : 'stone', orb.x, { big: true })
        clearOrb()
        float(710, -190, 'Crystallized', cyan)
        break
      }
      for (const f of foes)
        if (f.x < 1450 && !f.oil) {
          f.slow = 5
          f.frozen = true
          f.iceFrom = 'rain'
          f.windup = 0
          f.dash = false
          burst(f.x, -90, 45, cyan)
        }
      setWeather(false)
      float(720, -210, 'Frozen', cyan)
      break
    case 'pour': {
      graph.remove(o)
      const soaked = foes.filter(
        (f) => f.hp > 0 && !f.waiting && f.x <= 1450 && Math.abs(f.x - locked.x) <= 240
      )
      for (const f of soaked) {
        f.oil = true
        f.wet = 0
      }
      effects.push({
        pour: true,
        noun: o.noun,
        x: o.x,
        y: o.held ? -130 : -(o.lift || 0) - 40,
        w: propSize(o) * (o.held ? 0.58 : 1),
        targets: soaked,
        age: 0,
        life: 0.82,
      })
      float(
        locked.x,
        locked.y - 160,
        soaked.length > 1 ? 'Oil slick ×' + soaked.length : 'Oil slick'
      )
      break
    }
    case 'lightning':
      for (const f of foes) if (f.x <= 1450 && !f.oil) f.wet = 3
      setWeather(false)
      launch(2, '#90caff', true)
      break
    case 'reflect':
      if (o.noun === 'rush') {
        reverseRush()
        combo('Turnabout', 'Reflect rush')
        break
      }
      launch(3, '#ffb340', false, o.payload || null, true)
      if (foes.includes(o.caster)) shots.at(-1).locked = o.caster
      if (o.payload) shots.at(-1).size = o.size
      clearOrb()
      break
    case 'absorb':
      if (o.payload) {
        graph.add(o.payload, Math.max(300, o.x), { lift: Math.max(0, -o.y - 40), falling: true })
        float(245, -180, 'Caught!', cyan)
      } else {
        life = Math.min(5, life + 1)
        float(245, -180, '+ ♥', cyan)
      }
      clearOrb()
      break
    case 'grow':
      if (o.noun === 'crystal') {
        graph.remove(o)
        crystalWard = true
        burst(178, -75, 45, cyan)
        combo('Glass armor', 'Break shell → grow crystal')
        break
      }
      if (o.noun === 'seeds') {
        transform('vines')
        for (const f of foes)
          if (f.x <= 1450) {
            f.root = 6
            f.windup = 0
            f.dash = false
          }
        combo('Wild garden', 'Harvest spores → grow seeds')
        if (rain) waterVines()
        break
      }
      for (const f of foes)
        if (f.x < 1450) {
          f.slow = 3
          f.dash = false
          f.windup = 0
        }
      transform(o.noun, { big: true, burning: o.burning, shard: o.shard, fuse: o.fuse })
      break
    case 'burn':
      if (o.noun === 'vines') {
        launch(6, '#ff7625', true, null, false, 'fire')
        shots.at(-1).brushfire = true
        transform('ash')
        for (const f of foes) f.root = 0
        combo('Brushfire', 'Grow seeds → burn vines')
        break
      }
      if (o.noun === 'enemy') {
        if (source.stolen) combo('Borrowed flame', 'Steal fire → burn enemy')
        launch(2, '#ff842f', true, null, false, 'fire')
        const shot = shots.at(-1)
        shot.tailwind = gusting()
        shot.x = source.x
        shot.y = -(source.lift || 0) - propSize(source) * 0.72
        graph.remove(source)
        graph.add('ash', source.x)
        burst(source.x, -50, 20, '#ff9922')
      } else {
        const fuse = catalog.has(o.noun, 'container')
          ? { startTime: musicTime, duration: landing(6 * secondsPerBeat()), t: 0 }
          : null
        transform(o.noun, { big: o.big, burning: true, fuse })
      }
      if (rain && o.noun !== 'enemy') steam()
      break
    case 'break':
      if (o.noun === 'shield') {
        stripWard()
        break
      }
      launch(2, '#ffcc7b', true)
      const fragments = catalog.fragments[o.noun] || 'stone'
      transform(fragments, { shard: true, burning: o.burning })
      graph.add(fragments, o.x + 65, {
        shard: true,
        burning: o.burning,
      })
      break
    case 'throw': {
      const hot = o.burning || source || catalog.has(o.noun, 'hot'),
        big = o.big || mods.includes('big')
      launch(
        (big ? 4 : 2) + (hot ? 1 : 0),
        hot ? '#ff842f' : '#9cffff',
        !!hot,
        o.noun,
        big,
        hot ? 'fire' : null
      )
      if (catalog.has(o.noun, 'hot')) transform('ash')
      else graph.remove(o)
      break
    }
    case 'blast':
    case 'shatter':
      if (o.noun === 'crystal') {
        launch(o.charged ? 7 : 3, cyan, true, null, true, 'crystal')
        if (o.charged) combo('Prism storm', 'Break shell → spark crystal → ' + verb + ' crystal')
        else combo('Glass rain', 'Break shell → shatter crystal')
        graph.remove(o)
        break
      }
      if (o.noun === 'shield') {
        const owner = o.owner
        stripWard()
        shove(owner, owner.boss ? 55 : 145)
        float(owner.x, -165, 'Ward shattered', cyan)
        break
      }
      if (o.noun === 'enemy') {
        launch(4, '#baffff', true)
        break
      }
      launch(
        o.big ? 8 : 6,
        verb === 'blast' ? '#ff7829' : '#baffff',
        true,
        null,
        true,
        o.burning ? 'fire' : null
      )
      if (o.burning) {
        combo('Powder keg', 'Ignite fuel → blast it')
        transform('ash')
      } else graph.remove(o)
      break
    case 'scatter': {
      graph.remove(o)
      let sludge = false
      for (const f of foes) {
        if (f.x > 1450) continue
        if (!f.oil && (rain || f.wet > 0)) {
          f.clamped = Math.max(f.clamped || 0, 3)
          f.windup = 0
          f.dash = false
          delete f.hitAt
          burst(f.x, f.y - 26, 32, '#967963', 165)
          sludge = true
        } else {
          f.slow = Math.max(f.slow, 6)
          burst(f.x, -60, 40, '#b3c3cf')
        }
      }
      if (sludge) combo('Sludge', 'Scatter ash over wet enemies to jam them')
      float(690, -170, sludge ? 'Sludge · stuck' : 'Blinded')
      syncRush()
      break
    }
    case 'push':
      for (const f of foes) {
        if (f.x > 1450 || f.reversed) continue
        const charging = f.windup > 0 || f.dash
        if (!charging && f.x > 760) continue
        f.dash = false
        f.windup = 0
        delete f.hitAt
        const resisting = f.windResist > 0
        if (!resisting) f.windResist = 5
        shove(f, resisting ? 12 : f.boss ? 65 : 180)
        if (charging || resisting)
          float(f.x, f.y - 185, charging ? 'Interrupted' : 'Holding ground', cyan)
        burst(f.x, f.y - 38, 30, '#aefffb')
      }
      syncRush()
      if (graph.select('burning').length) {
        combo('Wildfire', 'Ignite fuel → push')
        const fuel = graph.select('burning')[0]
        graph.remove(fuel)
        graph.add('ash', fuel.x)
        launch(4, '#ff8321', true, null, false, 'fire')
        float(690, -190, 'Wildfire!')
      }
      break
    case 'shoot':
      effects.push({ beam: true, tipX, tipY, x: o.x, y: o.y, age: 0, life: 0.19 })
      accent(o.x, o.y, cyan, false)
      burst(o.x, o.y, 32, o.payload ? '#ffc078' : cyan, 310)
      float(o.x, o.y - 50, 'Intercepted!', cyan)
      clearOrb()
      shake = 5
      note(970, 0.2, 0.08, 110)
      break
    case 'spark':
      if (o?.noun === 'crystal') {
        transform('crystal', { charged: true })
        float(o.x, -130, 'Charged!', gold)
      } else launch(1, '#93fcff')
      break
  }
  syncRush()
  syncFrozen()
  refresh()
}
