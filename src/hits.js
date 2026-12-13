// The victim owns the sequence. No follow-up is scheduled on a dead target.
// Hits share a damage budget, so a multi-hit spell still costs one cast.
function strike(f, damage, color, recoil, heavy, volley = {}) {
  if (f.rotor || f.dynamo) {
    const protectedHp = 8 * (Number(f.rotor) + Number(f.dynamo))
    damage = Math.min(damage, Math.max(0, f.hp - protectedHp - (f.flurry?.remaining || 0)))
    if (!damage) {
      float(f.x, -228, f.rotor ? 'Drive locked' : 'Dynamo live', gold)
      return
    }
  }
  const floor = (f.max * (3 - f.act)) / 3
  if (f.boss && f.act < 3 && f.hp - (f.flurry?.remaining || 0) - damage <= floor) {
    damage = Math.max(0, f.hp - (f.flurry?.remaining || 0) - floor)
    heavy = true
  }
  if (f.flurry) {
    // A second projectile can add damage without resetting the launch timer.
    f.flurry.remaining = Math.min(f.hp, f.flurry.remaining + damage)
    f.flurry.total += damage
    return
  }
  if (!heavy) {
    f.hp -= damage
    shove(f, recoil)
    burst(f.x, f.y - 60, 50, color, 420)
    float(f.x, f.y - (f.boss ? 235 : 130), '−' + damage)
    if (f.hp <= 0) {
      fall(f)
      if (!f.printed) kills++
      burst(f.x, f.y - 60, 50, '#c27aff', 480)
    }
    return
  }
  // All victims of the same area spell share one rhythm.
  volley.pattern ??= nextGroove()
  f.flurry = {
    x: f.x,
    y: f.y,
    fireGroup: volley.element === 'fire' ? (volley.fireGroup ??= { kills: 0 }) : null,
    start: musicTime,
    delays: fillDelays(musicTime, song, volley.pattern),
    index: 0,
    total: damage,
    remaining: Math.min(damage, f.hp),
    color,
    recoil: recoil + f.recoil,
  }
  f.vy = f.recoil = f.windup = 0
  f.dash = false
  delete f.hitAt
  connectStrike(f)
}

function connectStrike(f) {
  const h = f.flurry,
    i = h.index,
    last = i === h.delays.length - 1
  const voice = last ? 3 : [0, 1, 2, 1, 0][i]
  const x = f.x + [-15, 18, -12, 0][voice],
    y = f.y - (f.boss ? 105 : 65) + [8, -12, 4, -4][voice]
  const amount = last ? h.remaining : Math.min(h.remaining, f.hp) / (h.delays.length - i)
  f.hp -= amount
  h.remaining -= amount
  f.flash = 0.22
  strikeSound(voice)
  effects.push({
    slash: true,
    x,
    y,
    color: h.color,
    angle: [-0.46, 3.54, -1.23, -0.27][voice],
    size: last ? 116 : 65,
    age: 0,
    life: last ? 0.19 : 0.115,
  })
  burst(x, y, last ? 40 : 14, h.color, last ? 460 : 260)
  shake = Math.max(shake, last ? 14 : 4 + i)
  if (!last) {
    freeze = Math.max(freeze, 0.014)
    return
  }
  f.hp = Math.round(f.hp)
  delete f.flurry
  impact(x, y, h.color, true)
  float(f.x, f.y - (f.boss ? 235 : 130), '−' + h.total)
  shove(f, h.recoil)
  if (f.hp <= 0) {
    fall(f, true)
    if (!f.printed) kills++
    if (h.fireGroup && ++h.fireGroup.kills === 3) {
      float(Math.min(f.x, 1180), -295, 'Triple knockout!', gold)
      combo('Three for one', 'Defeat three enemies with one burst of fire')
    }
    burst(x, y, 48, '#ffc973', 480)
  } else {
    f.vy = f.boss ? -130 : -310
    if (f.role === 'moth') f.vy = 0
    if (f.boss && f.act < 3 && f.hp <= (f.max * (3 - f.act)) / 3) {
      f.act++
      f.eclipse = f.act === 2 ? 11 : 6
      if (f.act === 2 && orb) clearOrb()
      f.x = Math.max(1070, f.x)
      f.slow = 0
      if (!graph.select('bell').length) graph.add('bell', 423, { falling: true, lift: 280 })
      f.enraged = true
      f.guard = true
      f.speed *= 1.32
      orbTimer = Math.min(orbTimer, 0.5)
      burst(f.x, y, 100, '#ff5467', 450)
      tell(
        f.act === 2
          ? 'Eclipse rising · a bell can interrupt it'
          : 'Final movement · silence the eclipse!'
      )
    }
  }
}

function advanceStrikes() {
  let finished = false
  for (const f of foes) {
    const h = f.flurry
    if (!h) continue
    // Keep progress across an audio loop. Freeze frames leave the clock running.
    if (musicTime < h.start) h.start = musicTime - (h.elapsed || 0)
    h.elapsed = Math.max(h.elapsed || 0, musicTime - h.start)
    const weight = f.boss ? 0.48 : 1
    const i = h.index,
      u = Math.min(1, (h.elapsed - h.delays[i]) / (h.delays[i + 1] - h.delays[i]))
    const ease = 1 - (1 - u) ** 2
    const end = h.delays.length - 1
    const offset = (k) => (k === 0 ? 0 : k === end ? 26 : k % 2 ? 39 : -7)
    const rise = (k) => (k === 0 ? 0 : k === end ? 103 : 18 + (64 * k) / end)
    f.x = h.x + weight * (offset(i) + (offset(i + 1) - offset(i)) * ease)
    f.y = h.y - weight * (rise(i) + (rise(i + 1) - rise(i)) * ease + 12 * u * (1 - u))
    h.tilt = weight * (i % 2 ? -0.36 : 0.4) * (1 - u * 0.7)
    f.flash = 0.22 - u * 0.2
    if (u < 1) continue
    h.index++
    connectStrike(f)
    if (!f.flurry) finished = true
  }
  if (finished) {
    foes = foes.filter((f) => f.hp > 0)
    syncWard()
    syncRush()
    syncFrozen()
    syncParts()
    refresh()
  }
}

// Render the four samples once. The pitch dive, midrange knock and short
// broadband crack have separate envelopes. A soft clip keeps peaks bounded.
let fillBus,
  hitSamples,
  lastContact = -1
function stopFill() {
  if (fillBus) fillBus.disconnect()
  fillBus = null
  lastContact = -1
}
function punchSample(i) {
  const last = i === 3,
    rate = audio.sampleRate
  const sample = audio.createBuffer(1, Math.floor(rate * (last ? 0.34 : 0.119)), rate)
  const data = sample.getChannelData(0)
  const pitch = [108, 141, 118, 59][i]
  let seed = 93 + i,
    low = 0
  for (let n = 0; n < data.length; n++) {
    const t = n / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    low += 0.35 * (noise - low)
    const phase = 2 * Math.PI * (pitch * t + 3.4 * (1 - Math.exp(-t * 82)))
    const body = Math.sin(phase) * Math.exp(-t * (last ? 17 : 48))
    const knock = Math.sin(phase * 2.35) * 0.52 * Math.exp(-t * 77)
    const snap =
      (noise - low) * 0.32 * Math.exp(-t * 230) + low * 1.25 * Math.exp(-t * (last ? 32 : 75))
    const tail = last ? 0.5 * Math.sin(2 * Math.PI * 47 * t) * Math.exp(-t * 13) : 0
    data[n] =
      Math.tanh(1.6 * (body + knock + snap + tail)) * Math.min(1, t * 500, (data.length - n) / 200)
  }
  return sample
}
function strikeSound(i) {
  if (!audio || muted || panel.open || musicTime === lastContact) return
  lastContact = musicTime
  if (!fillBus) {
    fillBus = audio.createGain()
    fillBus.gain.value = 0.7
    const warmth = audio.createBiquadFilter()
    warmth.type = 'lowpass'
    warmth.frequency.value = 2300
    warmth.Q.value = -3
    fillBus.connect(warmth).connect(audio.destination)
  }
  hitSamples ??= [0, 1, 2, 3].map(punchSample)
  const source = audio.createBufferSource(),
    gain = audio.createGain()
  source.buffer = hitSamples[i]
  gain.gain.value = [0.36, 0.31, 0.4, 0.54][i]
  source.connect(gain).connect(fillBus)
  source.start()
}
