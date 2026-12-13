// One carried node lives in the same graph as ground items. Copy only physical
// properties across a scene boundary, never IDs, references or motion state.
let entryCargo = null,
  departures = []
function carryData(o) {
  if (!o) return null
  const { noun, big, charged, shard, stolen, wreck } = o
  return { noun, big, charged, shard, stolen, wreck }
}
function hungry(action) {
  const role = action.phrase.split(' ')[1]
  return foes.find(
    (f) =>
      !f.flurry &&
      !f.reversed &&
      f.x <= 1450 &&
      catalog.matches(f.role, 'hungry') &&
      (role === 'enemy' || role === f.role)
  )
}
function releaseFriend(f) {
  departures.push({ role: f.role, x: f.x, y: f.y, age: 0 })
  foes = foes.filter((other) => other !== f)
  kills++
  syncRush()
  syncFrozen()
  syncWard()
}
function useRelic(verb, o, friend) {
  const held = graph.select('held')[0]
  if (verb === 'take' || verb === 'drop') {
    if (held) {
      graph.remove(held)
      graph.add(held.noun, verb === 'take' ? o.x : 312, {
        ...carryData(held),
        falling: true,
        lift: 104,
      })
    }
    if (verb === 'take') {
      graph.remove(o)
      graph.add(o.noun, 86, { ...carryData(o), held: true, lift: 108 })
      for (let j = 0; j < 20; j++)
        burst(o.x + ((86 - o.x) * j) / 20, -36 - 103 * Math.sin(j / 11), 2, gold, 42)
      note(330, 0.22, 0.07, 960)
      tell('Pocketed · ' + o.noun)
    }
    return true
  }
  if (verb === 'overload' || verb === 'power') {
    graph.remove(o)
    if (verb === 'power') {
      crystalWard = true
      combo('Backup power', 'Drain a battery to block one hit')
    } else {
      const volley = {}
      for (const f of foes) {
        if (!catalog.matches(f.role, 'machine') || f.x > 1450) continue
        const shorted = f.wet > 0
        if (shorted) {
          if (f.dynamo) disableSystem(f, 'dynamo')
          f.guard = false
          f.wet = 0
          combo('Short circuit', 'Get machines wet and overload a battery')
        }
        f.slow = 4
        effects.push({ bolt: true, x: f.x, life: 0.36, age: 0 })
        strike(f, shorted ? 6 : 2, cyan, 42, true, volley)
      }
      syncWard()
      syncRush()
    }
    burst(100, -120, 44, cyan, 245)
    return true
  }
  if (!['snack', 'feed', 'play', 'ring'].includes(verb)) return false
  graph.remove(o)
  const nearby = foes.filter((f) => f.x <= 1450 && !f.flurry && !f.reversed)
  if (verb === 'snack') {
    life = Math.min(5, life + 1)
    float(174, -205, '+ ♥', '#ff9bbb')
  } else if (friend) {
    releaseFriend(friend)
    float(friend.x, friend.y - 167, '♥', '#ff90a6')
    if (friend.role === 'mole') {
      const hiddenGuard = foes.find((f) => f.waiting && f.guard)
      if (hiddenGuard) hiddenGuard.undermined = true
      for (const f of nearby) {
        f.guard = false
        f.slow = 4
      }
      syncWard()
      combo('Tunnel friend', 'Feed a mole to undermine nearby wards')
    } else {
      crystalWard = true
      combo('Golden feather', 'Feed a griffin for a protective ward')
    }
  } else {
    const ringing = verb === 'ring'
    const melody = ringing ? [659, 988, 1318] : [392, 494, 587, 784]
    const delays = fillDelays(musicTime, song, melody.length)
    melody.forEach((v, i) => note(v, 0.51, 0.055, v, delays[i]))
    for (const f of nearby) {
      if (f.role === (ringing ? 'griffin' : 'ghost')) {
        releaseFriend(f)
        combo(
          ringing ? 'Homeward call' : 'Duet',
          ringing ? 'Ring the bell to call griffins home' : 'Play along with the violinists'
        )
      } else if (ringing && f.boss && f.eclipse > 0) {
        f.eclipse = 0
        f.guard = false
        f.slow = 5
        strike(f, 9, gold, 56, true)
        combo('Broken cadence', 'Ring a bell during the eclipse')
      } else {
        f.windup = 0
        f.dash = false
        f.slow = 4
        if (!ringing) f.root = 4
      }
    }
    if (!ringing && orb) {
      clearOrb()
      life = Math.min(5, life + 1)
    }
    effects.push({
      ring: true,
      x: 184,
      y: -84,
      color: ringing ? gold : cyan,
      size: 920,
      age: 0,
      life: 0.82,
    })
    syncWard()
    syncRush()
  }
  burst(100, -120, 46, gold, 265)
  return true
}
function drawRelic(noun, x, y) {
  ctx.save()
  ctx.translate(x, y - 38 + 4 * Math.sin(time * 4 + x))
  glow(0, 0, 56, '#ffde68')
  const metal = ctx.createLinearGradient(-24, 0, 22, 0)
  ;['#99401a', '#ffbd32', '#fff4b1', '#ed9420', '#834223'].forEach((c, i) =>
    metal.addColorStop(i / 4, c)
  )
  ctx.strokeStyle = '#391739'
  ctx.lineWidth = 4
  if (noun === 'battery') {
    ctx.fillStyle = metal
    ctx.fillRect(-10, -37, 20, 12)
    ctx.fillStyle = '#102234'
    ctx.beginPath()
    ctx.roundRect(-22, -29, 44, 62, 7)
    ctx.fill()
    ctx.strokeStyle = gold
    ctx.stroke()
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 3 ? '#ccff9f' : '#42ffb2'
      ctx.fillRect(-15, 16 - i * 13, 30, 9)
    }
  } else if (noun === 'berry') {
    for (const s of [-1, 1]) leafOval(s * 9, -24, 16, 7, s * -0.53, '#37852d')
    for (const [a, b] of [
      [-11, -5],
      [11, -6],
      [0, 11],
    ]) {
      leafOval(a, b, 17, 17, 0, '#50142c')
      leafOval(a, b - 1, 14, 14, 0, '#e4204f')
      leafOval(a - 4, b - 6, 5, 3, -0.4, '#ffcca5')
    }
  } else if (noun === 'bell') {
    leafOval(0, -22, 8, 10, 0, metal)
    ctx.stroke()
    leafOval(0, 21, 8, 9, 0, '#653315')
    ctx.fillStyle = metal
    ctx.beginPath()
    ctx.moveTo(-26, 18)
    ctx.bezierCurveTo(-11, 5, -25, -21, 0, -21)
    ctx.bezierCurveTo(25, -21, 11, 5, 26, 18)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    leafOval(0, 18, 28, 5, 0, '#683514')
    leafOval(0, 15, 27, 4, 0, metal)
    leafOval(0, 0, 5, 7, 0, '#116782')
  } else {
    ctx.rotate(0.75)
    ctx.fillStyle = metal
    ctx.beginPath()
    ctx.roundRect(-9, -42, 18, 84, 5)
    ctx.stroke()
    ctx.fill()
    for (let i = -2; i <= 2; i++) leafOval(0, i * 11, 3, 3, 0, '#30182f')
    for (const h of [-36, 31]) {
      ctx.fillStyle = '#153969'
      ctx.fillRect(-10, h, 20, 5)
    }
  }
  ctx.restore()
}
const visitors = {
  mole: [
    [0, 378],
    [384, 724],
    [725, 1105],
    [1106, 1448],
  ],
  griffin: [
    [0, 365],
    [366, 712],
    [713, 1098],
    [1099, 1448],
  ],
  ghost: [
    [0, 366],
    [366, 730],
    [730, 1094],
    [1094, 1448],
  ],
}
function drawVisitor(role, x, y, w, stride = 0) {
  if (!images.visitors.naturalWidth) return
  const [top, bottom] = role === 'mole' ? [34, 301] : role === 'griffin' ? [303, 680] : [682, 1086]
  const frame = Math.floor(role === 'mole' ? stride * 0.64 : beatAt(musicTime) * 5 + 40) % 4
  const [a, b] = visitors[role][frame],
    h = ((bottom - top) * w) / 362
  ctx.drawImage(images.visitors, a, top, b - a, bottom - top, x - w / 2, y - h, w, h)
}
function drawDepartures() {
  for (const d of departures) {
    const t = d.age
    ctx.save()
    ctx.globalAlpha = Math.max(0, 1 - t * t)
    drawVisitor(
      d.role,
      d.x + 200 * t * t,
      d.y + (d.role === 'mole' ? 140 : -380) * t * t,
      158,
      t * 12
    )
    ctx.restore()
  }
}
