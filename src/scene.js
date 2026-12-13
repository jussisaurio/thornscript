// World coordinates remain fixed as the backing store changes resolution.
const canvas = document.getElementById('scene')
let ctx = canvas.getContext('2d', { alpha: false })
function paintLayer(pen, paint) {
  const main = ctx
  try {
    ctx = pen
    paint()
  } finally {
    ctx = main
  }
}
function beginScene(newWorld) {
  resetFrameBudget()
  if (!newWorld) return
  compactScene = false
  rearLayer = null
  if (scale !== nativeScale) setSceneScale(nativeScale)
}
let H, scale, nativeScale
function setSceneScale(next) {
  scale = next
  canvas.width = 1440 * scale
  canvas.height = H * scale
}
function resize() {
  if (!innerWidth || !innerHeight) return
  nativeScale =
    (Math.min(devicePixelRatio, 2, Math.sqrt(12000000 / (innerWidth * innerHeight))) * innerWidth) /
    1440
  H = (1440 * innerHeight) / innerWidth
  resetFrameBudget()
  setSceneScale(nativeScale)
}
// Scale the scene canvas only when the browser actually misses frames.
// Ignore isolated hitches and background-tab gaps. Keep the chosen scale
// through the world so a new wave doesn't cause a cycle of reallocations.
let sampledFrames = 0,
  slowFrames = 0,
  compactScene = false
function resetFrameBudget() {
  sampledFrames = slowFrames = 0
}
function checkFrameBudget(ms) {
  const minimum = 960 / 1440
  if (ms <= 0 || ms > 250) return
  if (ms > 24) slowFrames++
  if (++sampledFrames < 15) return
  if (slowFrames >= 2) {
    if (scale > 1.05) setSceneScale(Math.max(1, scale * 0.75))
    else if (!compactScene) compactScene = true
    else if (scale > minimum) setSceneScale(Math.max(minimum, scale * 0.8))
  }
  resetFrameBudget()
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
    if (f.role === 'king') {
      // Keep the winding and rotor legible through the ward.
      const rim = ctx.createRadialGradient(0, 0, w * 0.39, 0, 0, w * 0.72)
      rim.addColorStop(0, '#155be900')
      rim.addColorStop(0.78, '#155be925')
      rim.addColorStop(1, '#89fdff80')
      ctx.fillStyle = rim
    } else ctx.fillStyle = '#155be944'
    ctx.shadowColor = '#167cff'
    ctx.shadowBlur = compactScene ? 0 : 14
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

function glow(x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color + '00')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function sprite(key, x, y, w, rotation = 0) {
  key = catalog.sprites[key] || key
  if (['scrap', 'drum', 'burner'].includes(key)) return factoryProp(key, x, y, w, rotation)
  const img = images[key]
  if (!img.naturalWidth) return
  const h = (w * img.height) / img.width
  ctx.save()
  ctx.translate(x, y - h / 2)
  ctx.rotate(rotation)
  ctx.drawImage(img, -w / 2, -h / 2, w, h)
  if (key === 'barrel') oilMark(w * 0.014)
  ctx.restore()
}
function shadow(x, w) {
  ctx.save()
  ctx.translate(x, 2)
  ctx.scale(1, 0.17)
  glow(0, 0, w * 0.68, '#061725')
  ctx.restore()
}
function badge(x, y, text, lit) {
  ctx.save()
  ctx.translate(x, y)
  ctx.font = 'bold 17px Georgia'
  ctx.textAlign = 'center'
  const w = ctx.measureText(text).width + 29
  ctx.beginPath()
  ctx.roundRect(-w / 2, -29, w, 31, 7)
  ctx.fillStyle = lit ? '#fff1b1' : '#08252ded'
  ctx.fill()
  ctx.strokeStyle = lit ? '#fff' : '#ebce8a'
  ctx.lineWidth = 1.3
  ctx.stroke()
  ctx.fillStyle = lit ? '#0c333a' : gold
  ctx.fillText(text, 0, -8)
  ctx.fillStyle = gold
  ctx.rotate(Math.PI / 4)
  ctx.fillRect(4, 4, 6, 6)
  ctx.restore()
}
function propSize(o) {
  return catalog.sizes[o.noun] * (o.big ? 1.38 : o.shard ? 0.62 : 1)
}
function item(o, dx) {
  if (o.held) {
    ctx.save()
    ctx.translate(o.x + dx, -110 + 6 * Math.sin(time * 4))
    ctx.scale(0.58, 0.58)
    glow(0, -34, 62, '#5bfaff')
    item({ noun: o.noun, x: 0, big: o.big, charged: o.charged }, 0)
    ctx.restore()
    return
  }
  if (['battery', 'berry', 'bell', 'flute'].includes(o.noun)) {
    drawRelic(o.noun, o.x + dx, -(o.lift || 0))
    return
  }
  const x = o.x + dx,
    lit = selected.has(o),
    y = 6 - (o.lift || 0),
    w = propSize(o)
  shadow(x, w)
  if (o.wreck) glow(x, y - w / 2, w * 0.81, cyan)
  if (lit) {
    glow(x, y - w / 2, w, cyan)
    if (progress.plant) {
      ctx.save()
      ctx.translate(x, y - w * 0.54)
      focusBrackets(w * 0.57, w * 0.48)
      ctx.restore()
    }
  }
  if (o.burning || ['fire', 'burner'].includes(o.noun)) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    glow(x, y - w * 0.78, w * (0.8 + 0.08 * Math.sin(time * 10)), '#ff7600')
    ctx.restore()
    for (let i = 0; i < 14; i++) {
      const n = (time * 1.3 + i * 0.37) % 1
      glow(x + Math.sin(i * 42 + n * 3) * 20, y - w * 0.6 - n * 75, 4 * (1 - n), '#ffb81a')
    }
  }
  if (o.noun === 'seeds' || o.noun === 'crystal') drawLoot(o, x, y, w)
  else if (o.noun === 'ash') {
    ctx.save()
    ctx.translate(x, y - 7)
    for (let i = 0; i < 32; i++) {
      const u = Math.sin(i * 37)
      ctx.fillStyle = ['#342e42', '#555062', '#868395', '#ef693a'][i % 4]
      ctx.beginPath()
      ctx.ellipse(
        u * 33,
        -(1 - Math.abs(u)) * 16 * Math.abs(Math.sin(i * 24)),
        i % 4 === 3 ? 2 : 8,
        3,
        0,
        0,
        Math.PI * 2
      )
      ctx.fill()
    }
    for (let i = 0; i < 6; i++) {
      const t = (time * 0.5 + i * 0.17) % 1
      ctx.globalAlpha = 0.5 * (1 - t)
      glow(13 * Math.sin(i + t * 2), -12 - 47 * t, 10 + t * 20, '#554f62')
    }
    ctx.restore()
  } else if (o.noun === 'wood') {
    ctx.save()
    ctx.translate(x, y - 9)
    for (let j = 0; j < 4; j++) {
      ctx.rotate(j % 2 ? 0.6 : -0.44)
      ctx.fillStyle = '#9b4a1f'
      ctx.strokeStyle = '#251919'
      ctx.lineWidth = 3
      ctx.fillRect(-w / 2, -j * 8, w, 12)
      ctx.strokeRect(-w / 2, -j * 8, w, 12)
    }
    ctx.restore()
  } else sprite(o.noun, x, y, w, o.angle || 0)
  if (o.fuse) drawFuse(x, y, w, o.fuse.t)
  else if (o.burning) flames(x, y - w * 0.84, w * 1.25)
  if (o.burning || ['fire', 'burner'].includes(o.noun)) flames(x, y - w * 0.62, w * 0.9)
}
function draw() {
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  const ground = H * 0.724
  if (crossing()) {
    drawCrossing(crossing(), ground)
    return drawReward()
  }
  ctx.save()
  ctx.translate(shake * (Math.random() - 0.5), shake * (Math.random() - 0.5))
  ctx.translate(720, ground)
  ctx.scale(zoom, zoom)
  ctx.translate(-720, -ground)
  paintForest(ground)
  ctx.translate(-camera, ground)
  const groove = beatAt(musicTime)
  if (!progress.plant) fireflies(groove)
  if (stages[level].realm === undefined) drawChorus()
  drawDepartures()
  if (phase === 'playing') drawOpening()
  for (const obj of graph.nodes.values())
    if (props.has(obj.noun)) item(obj, obj.held && phase === 'walking' ? walkDistance() : 0)
  if (phase === 'walking') {
    for (const [noun, x] of clearings[level + 1]) item({ noun, x }, spacing)
    const upcoming = waves[level + 1]
    for (const [x, , , role] of stages[level + 1].sequential ? upcoming.slice(0, 1) : upcoming) {
      const boss = role === 'elder'
      shadow(spacing + x, boss ? 227 : 132)
      if (role === 'oak') drawOak(spacing + x, 0, 211, 0)
      else if (species[role]) drawSpecies({ role }, spacing + x, role === 'moth' ? -123 : 0, 132)
      else pose(boss ? 'elder' : 'imp', 8, spacing + x, 0, boss ? 227 : 132)
    }
  }
  drawMage()
  if (progress.safe > 0) {
    ctx.save()
    ctx.globalAlpha = Math.min(0.74, progress.safe) * (0.8 + 0.2 * Math.cos(time * 12))
    sigil(178, -82, 100, -time)
    ctx.restore()
  }
  if (crystalWard && phase !== 'walking') sigil(178, -82, 102, time * 0.3)
  drawRemains()
  if (progress.finale) drawFinale(ground)
  const preview = input.value ? graph.resolve(input.value) : null
  const marked = preview?.aim ? selectFoe(foes, preview.aim) : preview?.target?.owner
  // Keep approaching machines in front of the king's ward. Do not reorder
  // the combat array, which controls targeting.
  const urgent = (f) => Number(f.windup > 0 || f.dash)
  const paintOrder = progress.plant
    ? [...foes].sort((a, b) => urgent(a) - urgent(b) || b.x - a.x)
    : foes
  for (const f of paintOrder) {
    const w =
        machineSize[f.role] ||
        (f.role === 'oak'
          ? 211
          : f.boss
            ? 298
            : visitors[f.role]
              ? 166
              : f.role === 'snail'
                ? 166
                : 132),
      x = f.x
    if (f === marked) sigil(x, f.y - w * 0.46, w * 0.63, time * 0.52)
    drawFoe(f, w)
    ctx.save()
    ctx.translate(0, f.y)
    const width = f.role === 'king' ? 144 : progress.plant ? 86 : 72,
      y = f.role === 'king' ? -w * 1.1 - 31 : -w * 0.96 - 13
    if (!f.boss) {
      ctx.fillStyle = '#170d20'
      ctx.beginPath()
      ctx.roundRect(x - width / 2 - 3, y - 3, width + 6, 12, 6)
      ctx.fill()
      ctx.fillStyle = progress.plant ? '#ff7584' : '#ff4669'
      ctx.fillRect(x - width / 2, y, (width * f.hp) / f.max, 6)
    }
    paintThreat(f, w)
    if (f.clamped > 0 && progress.plant?.jam > 0) {
      alloy(x - 49, -25, 98, 20)
      for (const side of [-1, 1]) hub(x + side * 35, -16, 8, '#ff453d')
    }
    if (f.root > 0) drawRoots(x, w)
    if (f.frozen && f.slow > 0) paintIce(w, x)
    if (f.boss && !f.guard) drawHeart(x, -135)
    if (f.role === 'king') drawArmor(f, x, y, width)
    ctx.restore()
  }
  for (const s of shots) {
    const f = shotTarget(s)
    if (!f || !s.t || s.verb === 'lightning') continue
    for (let i = 10; i >= 0; i--) {
      const t = Math.max(0, s.t - i * 0.016),
        x = s.x + (f.x - s.x) * t,
        y = s.y + (f.y - (f.boss ? 105 : 64) - s.y) * t - (s.flight?.[1] ?? 510) * t * (1 - t)
      glow(x, y, (12 - i) * (s.area ? 6 : 3), s.color)
      if (i === 9 || i === 5) quaver(x, y - 20, 0.85, t * 0.9 - 0.4, gold)
      if (!i) trail(x, y, s.color, s.area)
      if (!i && s.sprite) {
        const w = s.size * (s.big && s.size < 119 ? 1 + t * 0.45 : 1)
        shadow(x, w * 0.84)
        if (s.sprite === 'wood') item({ noun: 'wood', x, lift: -y - 13 }, 0)
        else if (!['fire', 'burner'].includes(s.sprite))
          sprite(s.sprite, x, y + w * 0.5, w, s.angle + t * 6)
        if (s.element === 'fire') flames(x, y + w * 0.1, w)
      }
    }
  }
  paintOrb()
  renderEffects()
  const elder = foes.find((f) => f.boss)
  if (elder) drawEclipse(elder, ground)
  for (const p of dust) {
    ctx.globalAlpha = Math.min(1, p.ttl * 3)
    ctx.fillStyle = p.color
    ctx.fillRect(p.x, p.y, p.r, p.r)
  }
  ctx.textAlign = 'center'
  ctx.font = 'bold 32px Georgia'
  ctx.lineWidth = 5
  for (const l of labels) {
    ctx.globalAlpha = Math.min(1, l.ttl * 3)
    ctx.strokeStyle = '#081820'
    ctx.strokeText(l.text, l.x, l.y)
    ctx.fillStyle = l.color
    ctx.fillText(l.text, l.x, l.y)
  }
  if (chain > 0) {
    ctx.globalAlpha = 1
    ctx.font = 'bold 21px Georgia'
    ctx.strokeStyle = '#08222b'
    ctx.strokeText('✦  +' + chain + ' chain', 165, -192)
    ctx.fillStyle = gold
    ctx.fillText('✦  +' + chain + ' chain', 165, -192)
  }
  drawHeckle(ground)
  ctx.restore()
  drawReward()
  if (hurt > 0) {
    ctx.fillStyle = 'rgba(255,22,55,' + hurt * 0.62 + ')'
    ctx.fillRect(0, 0, 1440, H)
  }
}
