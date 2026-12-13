// Three depths of machinery share the music clock. Only the working line
// follows the combat camera and the direction of the player's drive.
function alloy(x, y, w, h, vertical = false, brass = false, pen = ctx) {
  const grad = pen.createLinearGradient(x, y, x + (vertical ? w : 0), y + (vertical ? 0 : h))
  const colors = brass
    ? ['#442331', '#ffb04a', '#fff3a7', '#cc6b22', '#713529', '#321b26', '#b36128']
    : ['#121427', '#667698', '#c0d3d7', '#576883', '#283451', '#0e1124', '#445070']
  for (const [i, t] of [0, 0.09, 0.16, 0.29, 0.58, 0.91, 1].entries())
    grad.addColorStop(t, colors[i])
  pen.fillStyle = grad
  pen.fillRect(x, y, w, h)
  pen.strokeStyle = '#090d1e'
  pen.lineWidth = 2
  pen.strokeRect(x, y, w, h)
}
function hub(x, y, r, ink, pen = ctx) {
  leafOval(x, y, r, r, 0, '#090d1e', pen)
  leafOval(x, y, r * 0.79, r * 0.79, 0, ink, pen)
  leafOval(x, y - r * 0.36, r * 0.47, r * 0.21, 0, '#ffffff77', pen)
}
// Bake each fixed gear design once. Rotation and position still follow the beat.
const gearSprites = new Map()
function cog(x, y, r, angle, light, teeth = 20) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  if (typeof OffscreenCanvas === 'undefined') {
    ctx.scale(r / 100, r / 100)
    paintGear(ctx, light, teeth)
  } else {
    const radius = r > 100 ? 256 : r > 42 ? 128 : 64
    const key = light + '/' + teeth + '/' + radius
    let image = gearSprites.get(key)
    if (!image) {
      const half = radius * 1.125
      image = new OffscreenCanvas(2 * half, 2 * half)
      const pen = image.getContext('2d')
      pen.translate(half, half)
      pen.scale(radius / 100, radius / 100)
      paintGear(pen, light, teeth)
      gearSprites.set(key, image)
    }
    const half = r * 1.125
    ctx.drawImage(image, -half, -half, half * 2, half * 2)
  }
  ctx.restore()
}
function paintGear(ctx, light, teeth) {
  const turn = (2 * Math.PI) / teeth
  ctx.beginPath()
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(91, (-51 * Math.PI) / teeth)
    ctx.lineTo(104, (-35 * Math.PI) / teeth)
    ctx.lineTo(104, (35 * Math.PI) / teeth)
    ctx.lineTo(91, (51 * Math.PI) / teeth)
    ctx.rotate(turn)
  }
  ctx.closePath()
  ctx.moveTo(70, 0)
  ctx.arc(0, 0, 70, 0, Math.PI * 2, true)
  const rim = ctx.createLinearGradient(-55, -95, 65, 90)
  for (const [i, col] of ['#ffda88', '#ad572c', '#432537', '#99502a', '#ffbb4e'].entries())
    rim.addColorStop(i / 4, col)
  ctx.strokeStyle = '#100e20'
  ctx.lineWidth = 9
  ctx.stroke()
  ctx.fillStyle = rim
  ctx.fill('evenodd')
  ctx.strokeStyle = '#ffdd9266'
  ctx.lineWidth = 2
  ctx.stroke()
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4)
    alloy(-8, 12, 16, 63, true, false, ctx)
    hub(0, 81, 4, '#ffb554', ctx)
  }
  hub(0, 0, 35, '#825234', ctx)
  hub(0, 0, 25, '#363859', ctx)
  hub(0, 0, 13, light, ctx)
}
// Two fixed spans per room. Only slats and cargo move relative to a span.
const rollerSprites = new Map()
function paintTrack(pen, length, light) {
  // Triangular steel spans and a suspended return track.
  pen.strokeStyle = '#15182d'
  pen.lineWidth = 7
  pen.beginPath()
  pen.moveTo(0, 28)
  for (let i = 0; i < length; i += 92) {
    pen.lineTo(i + 46, 59)
    pen.lineTo(i + 92, 28)
  }
  pen.stroke()
  alloy(0, 56, length, 8, false, false, pen)
  alloy(0, 1, length, 27, false, false, pen)
  for (let i = -2; i < length / 37 + 2; i++) {
    hub(i * 37, 18, 8, '#718498', pen)
  }
  for (let i = 0; i < length; i += 115) {
    pen.fillStyle = light
    pen.fillRect(i, 29, 53, 3)
  }
}
function rollerLine(x, y, length, offset, light, tilt, heat) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.beginPath()
  ctx.rect(0, -95, length, 185)
  ctx.clip()
  for (let i = -1; i <= length / 182 + 1; i++) {
    const at = i * 182 + (offset % 182)
    if (heat) {
      ctx.fillStyle = '#ff7923'
      ctx.fillRect(at - 41, -30, 82, 30)
      ctx.fillStyle = '#ffdf6e'
      ctx.fillRect(at - 41, -30, 82, 6)
      glow(at, -12, 71, '#ff5719')
    } else {
      // Partially assembled chassis in cradles.
      alloy(at - 39, -17, 78, 18)
      alloy(at - 23, -45, 46, 29, false, true)
      hub(at, -31, 10, light)
      for (const side of [-1, 1]) alloy(at + side * 30 - 6, -37, 12, 24, true)
    }
  }
  if (typeof OffscreenCanvas === 'undefined') paintTrack(ctx, length, light)
  else {
    const key = light + '/' + length
    let track = rollerSprites.get(key)
    if (!track) {
      track = new OffscreenCanvas(length, 68)
      const pen = track.getContext('2d')
      pen.translate(0, 2)
      paintTrack(pen, length, light)
      rollerSprites.set(key, track)
    }
    ctx.drawImage(track, 0, -2)
  }
  ctx.fillStyle = '#101426'
  for (let i = -1; i <= length / 37 + 1; i++) ctx.fillRect(i * 37 + (offset % 37), 0, 4, 10)
  ctx.restore()
}
let steamPuff
function steamJet(x, y, age, strength) {
  if (!steamPuff && typeof OffscreenCanvas !== 'undefined') {
    steamPuff = new OffscreenCanvas(128, 128)
    const pen = steamPuff.getContext('2d')
    leafOval(64, 64, 56, 64, 0, '#defaff44', pen)
    const light = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
    light.addColorStop(0, '#defaff')
    light.addColorStop(1, '#defaff00')
    pen.fillStyle = light
    pen.fillRect(0, 0, 128, 128)
  }
  ctx.save()
  const count = compactScene ? 6 : 15
  for (let j = 0; j < count; j++) {
    const t = (age * 1.35 + j / count) % 1
    ctx.globalAlpha = Math.min(1, (1 - t) * (compactScene ? 0.95 : 0.67) * strength)
    const radius = 12 + 54 * t
    const dx = Math.sin(j * 438) * t * 42
    const cy = y - t * 205 * strength
    if (steamPuff) ctx.drawImage(steamPuff, x + dx - radius, cy - radius, 2 * radius, 2 * radius)
    else glow(x + dx, cy, radius, '#defaff')
  }
  ctx.restore()
}
function hydraulic(x, y, width, light, lit) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(width / 230, 1)
  for (const side of [-1, 1]) {
    alloy(side * 72 - 13, -1450, 26, 1382, true)
    alloy(side * 72 - 23, -155, 46, 91, true, true)
    for (let i = 0; i < 4; i++) alloy(side * 72 - 26, -151 + i * 12, 52, 7)
  }
  alloy(-37, -1300, 74, 1220, true)
  alloy(-53, -209, 106, 52, false, true)
  alloy(-45, -168, 90, 90, true)
  alloy(-100, -97, 200, 40)
  alloy(-115, -67, 230, 63, false, true)
  ctx.fillStyle = '#18162a'
  ctx.fillRect(-112, -49, 224, 28)
  for (let j = -104; j < 100; j += 32) {
    ctx.fillStyle = '#ffaa35'
    ctx.beginPath()
    ctx.moveTo(j, -23)
    ctx.lineTo(j + 13, -47)
    ctx.lineTo(j + 29, -47)
    ctx.lineTo(j + 16, -23)
    ctx.fill()
  }
  for (const side of [-1, 1]) hub(side * 83, -79, 9, lit ? light : '#53363b')
  alloy(-118, -16, 236, 16)
  if (lit) {
    ctx.fillStyle = light
    ctx.fillRect(-108, -5, 216, 5)
    glow(0, -79, 32, light)
  }
  ctx.restore()
}
// Render only the distant machinery into a bounded layer. The moving camera
// still pans it every frame. All interactive parts stay on the main canvas.
let rearLayer
function factoryBackdrop(id, g, beat, color, p, pan) {
  if (!p || phase !== 'playing' || typeof OffscreenCanvas === 'undefined')
    return paintWorkshop(id, g, beat, color, p, pan)
  const density = Math.min(0.8, 1024 / g)
  if (!rearLayer || rearLayer.g !== g) {
    const image = new OffscreenCanvas(Math.ceil(1504 * density), Math.ceil((g + 12) * density))
    rearLayer = { image, g, pen: image.getContext('2d') }
  }
  const layer = rearLayer
  const delta = Math.abs(musicTime - layer.at)
  if (
    layer.plant !== p ||
    layer.id !== id ||
    layer.compact !== compactScene ||
    (!compactScene && (delta >= 1 / 30 - 0.001 || Math.abs(pan - layer.pan) > 24)) ||
    layer.controls !== p.controls
  ) {
    paintLayer(layer.pen, () => {
      ctx.setTransform(density, 0, 0, density, 32 * density, 8 * density)
      ctx.clearRect(-32, -8, 1504, g + 12)
      paintWorkshop(id, g, beat, color, p, compactScene ? 0 : pan, compactScene)
    })
    if (compactScene) {
      layer.floor = new OffscreenCanvas(1260, 140)
      paintLayer(layer.floor.getContext('2d'), () => {
        ctx.setTransform(0.7, 0, 0, 0.7, 126, -2.1)
        deckGears(0, color)
      })
    }
    layer.plant = p
    layer.controls = p.controls
    layer.id = id
    layer.at = musicTime
    layer.compact = compactScene
    layer.pan = compactScene ? 0 : pan
  }
  const shift = compactScene ? Math.max(-25, Math.min(25, -pan * 0.45)) : (layer.pan - pan) * 0.55
  ctx.drawImage(
    layer.image,
    -32 + shift,
    -8,
    layer.image.width / density,
    layer.image.height / density
  )
  if (compactScene) {
    ctx.save()
    ctx.translate(shift, 0)
    factoryBand(g, beat, id, p.controls)
    ctx.restore()
  }
}
function paintWorkshop(id, g, beat, color, p, pan, still = false) {
  ctx.drawImage(
    images.factory,
    0,
    [1, 342, 684][id - 4],
    1536,
    334,
    -38 - pan * 0.16,
    -6,
    1516,
    g + 7
  )
  // The rear line is scenery. Only the working conveyor needs to show speed.
  const sceneryBeat = reduceFactoryMotion?.matches ? 0 : beat * 0.5
  const spin = (sceneryBeat * Math.PI) / 8
  ctx.save()
  ctx.translate(-pan * 0.42, 0)
  // Suspended power loops sag between the overhead hangers.
  for (let i = -1; i < 6; i++) {
    const x = i * 336 + 25
    for (let k = 0; k < 3; k++) {
      ctx.beginPath()
      ctx.moveTo(x, -15)
      ctx.quadraticCurveTo(
        x + 153 + 24 * k,
        g * (0.32 + k * 0.072) + 7 * Math.cos(spin + i),
        x + 336,
        -15
      )
      ctx.strokeStyle = '#0c1123'
      ctx.lineWidth = 13 - k * 3
      ctx.stroke()
      ctx.strokeStyle = '#956a4e'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    alloy(x - 6, -4, 12, g * 0.53, true)
  }
  ctx.globalAlpha = 0.7
  rollerLine(-90, g * 0.48, 1680, sceneryBeat * 37, color, id === 5 ? 0.09 : -0.069, id === 5)
  ctx.globalAlpha = 1
  // Reciprocating rams run in opposition across the shop.
  for (const [i, x] of (id === 5
    ? [88, 375, 1350]
    : id === 6
      ? [95, 1350]
      : [340, 1110]
  ).entries()) {
    const cycle = 0.5 + 0.5 * Math.cos(spin * 4 + i * Math.PI)
    hydraulic(x, g * (0.24 + 0.24 * cycle ** 3), id === 5 ? 134 : 104, color, false)
  }
  ctx.translate(-pan * 0.23, 0)
  rollerLine(-80, g * 0.69, 1620, -sceneryBeat * 65, color, 0.016, id === 5)
  for (const side of [-1, 1]) {
    const x = side < 0 ? -42 : 1482,
      y = g * 0.63
    const radius = id === 6 ? 231 : 174
    const a = side * spin
    cog(x, y, radius, a, color, 24)
    cog(x - side * radius * 1.13, y - radius * 0.94, radius * 0.5, -2 * a + 0.13, color, 12)
    const cx = x + radius * 0.53 * Math.cos(a),
      cy = y + radius * 0.53 * Math.sin(a)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(Math.atan2(g + 42 - cy, x - side * 125 - cx))
    alloy(0, -13, Math.hypot(g + 42 - cy, x - side * 125 - cx), 26)
    hub(0, 0, 22, '#bb7635')
    ctx.restore()
  }
  ctx.restore()
  ctx.save()
  ctx.translate(-pan, 0)
  const controls = p?.controls || []
  ctx.save()
  ctx.translate(pan * 0.35, 0)
  if (!still) factoryBand(g, beat, id, controls)
  ctx.restore()
  // Keep the band and decorative gears behind the same veil. Leave the
  // room's blue, copper or violet light visible above a quiet combat lane.
  const depth = ctx.createLinearGradient(0, 0, 0, g)
  depth.addColorStop(0, '#080e20aa')
  depth.addColorStop(0.4, ['#10253b99', '#27192c99', '#21193399'][id - 4])
  depth.addColorStop(0.62, '#0b14259e')
  depth.addColorStop(0.79, '#0b1425c4')
  depth.addColorStop(1, '#10182b94')
  ctx.fillStyle = depth
  ctx.fillRect(-160, -12, 1760, g + 16)
  ctx.restore()
}
function driveWorks(id, g, beat, color, p, pan) {
  ctx.save()
  ctx.translate(-pan, 0)
  const controls = p?.controls || []
  if (p) {
    drawPlant(p, g, beat)
    overheadWorks(p, g, beat, controls)
  }
  if (p ? controls.includes('piston') : id !== 4) {
    const press = p?.press
    const { x, bottom, t } = pressPose(press, g, beat)
    const reach = press?.boosted ? 230 : 150
    if (t > 0 && t < 1) {
      ctx.fillStyle = '#ff751b33'
      ctx.fillRect(x - reach, bottom, reach * 2, g - bottom)
      ctx.fillStyle = '#ffb846'
      ctx.fillRect(x - reach, g - 7, reach * 2, 7)
    }
    const live = p?.armed || graph.select('piston').length > 0
    ctx.save()
    if (!live && !press) ctx.globalAlpha = 0.32
    const full = press?.boosted || p?.pressurized
    hydraulic(x, bottom, full ? 430 : 280, full ? gold : color, live || !!press)
    if (full) {
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) hub(x + side * (64 + 34 * i), bottom - 36, 10, gold)
      glow(x, bottom - 12, 80, gold)
    }
    ctx.restore()
    if (p) powerSocket('piston', x, bottom - 36)
  }
  if (p ? controls.includes('valve') : id !== 4) {
    // Steam main and red handwheel.
    ctx.save()
    if (!graph.select('valve').length && !p?.steam && !p?.pressurized) ctx.globalAlpha = 0.32
    alloy(-105, g - 104, 540, 29, false, true)
    alloy(426, g - 104, 28, 106, true, true)
    hub(440, g - 90, 23, '#8d562b')
    for (const xx of [204, 365, 414]) alloy(xx - 8, g - 111, 16, 44, true)
    alloy(271, g - 185, 37, 190, true, true)
    alloy(262, g - 192, 55, 26)
    ctx.save()
    ctx.translate(290, g - 94)
    ctx.rotate(p?.pressurized ? Math.min(1, (p.age - p.sealedAt) * 4) * 2 : (p?.steam || 0) * 3)
    ctx.strokeStyle = '#451628'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.arc(0, 0, 33, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.strokeStyle = '#ff4337'
    ctx.lineWidth = 8
    ctx.stroke()
    for (let i = 0; i < 5; i++) {
      ctx.rotate((2 * Math.PI) / 5)
      ctx.fillStyle = '#db3435'
      ctx.fillRect(-3, 0, 6, 33)
    }
    hub(0, 0, 12, '#ffc177')
    ctx.restore()
    if (p?.pressurized) {
      alloy(254, g - 211, 72, 18, false, true)
      hub(290, g - 202, 9, gold)
    }
    if (!p || graph.select('valve').length) {
      steamJet(
        290,
        g - 194,
        reduceFactoryMotion?.matches ? 0.5 : time,
        stages[level].hydraulic ? 0.82 : 0.5
      )
      glow(290, g - 94, 17, gold)
    }
    ctx.restore()
    if (p) powerSocket('valve', 290, g - 94)
    if (p?.steam > 0)
      for (let i = 0; i < 7; i++)
        steamJet(290 + i * 176, g - 8, time + i, Math.min(1.7, p.steam * 3))
  }
  ctx.restore()
}
function drawFactory(id, g) {
  const img = images.factory
  if (!img.naturalWidth) return
  const p = progress.plant?.realm === id ? progress.plant : null
  const beat = beatAt(musicTime)
  const color = ['#49ecff', '#ff872d', '#ed71ff'][id - 4]
  const pan = phase === 'walking' ? 0 : camera
  const belt = p && stages[level].controls?.includes('belt')
  const live = belt && graph.select('belt').length
  const offset = belt ? (p?.travel ?? -beat * 40) : 0
  ctx.save()
  factoryBackdrop(id, g, beat, color, p, pan)
  driveWorks(id, g, beat, color, p, pan)
  const floor = ctx.createLinearGradient(0, g, 0, H)
  floor.addColorStop(0, '#444870')
  floor.addColorStop(0.4, '#121329')
  floor.addColorStop(1, '#060915')
  ctx.fillStyle = floor
  ctx.fillRect(-10, g, 1460, H - g + 10)
  ctx.translate(-pan, g)
  if (p?.reverse > 0) {
    alloy(1190, -128, 30, 128, true, true)
    hub(1205, -121, 17, '#ff453d')
  }
  alloy(-200, 0, 1840, 31)
  for (let j = -3; j <= 18; j++) {
    const x = j * 92 + (offset % 92)
    ctx.fillStyle = '#0a0c1a'
    ctx.fillRect(x, 0, 4, 30)
    hub(x + 13, 18, 5, '#515476')
    ctx.save()
    ctx.translate(x + 50, 0)
    if (p?.reverse > 0) ctx.scale(-1, 1)
    ctx.fillStyle = p?.reverse > 0 ? cyan : p?.jam > 0 ? '#ff3e27' : live ? '#ffce67' : '#465169'
    if (belt)
      for (let k = -15; k < 16; k += 16) {
        ctx.beginPath()
        ctx.moveTo(k + 3, 4)
        ctx.lineTo(k - 8, 15)
        ctx.lineTo(k + 3, 26)
        ctx.lineTo(k + 12, 26)
        ctx.lineTo(k + 1, 15)
        ctx.lineTo(k + 12, 4)
        ctx.fill()
      }
    ctx.restore()
  }
  ctx.fillStyle = color
  ctx.fillRect(-200, 0, 1840, 3)
  if (compactScene && rearLayer?.id === id && rearLayer.floor) {
    ctx.drawImage(rearLayer.floor, -180, 3, 1800, 200)
  } else deckGears(offset, color)
  ctx.globalAlpha = 1
  if (p && belt) powerSocket('belt', 346, 16)
  ctx.restore()
}

function deckGears(offset, color) {
  for (let i = -1; i < 13; i++) {
    const x = i * 122
    ctx.globalAlpha = 0.28
    cog(x, 93, 61, offset / 61, color, 14)
  }
  ctx.globalAlpha = 0.38
  alloy(-200, 115, 1840, 23)
  for (let i = 0; i < 6; i++) {
    const x = i * 288
    hub(x, 116, 14, color)
    ctx.globalAlpha = 0.09
    glow(x, 110, 89, color)
  }
}

function pressPose(press, g, beat) {
  const t = press?.t || 0
  const fall = Math.max(0, (t - 0.58) / 0.42) ** 2
  const lift = Math.min(1, (press?.retract || 0) / 0.68)
  const idle = g * 0.33 + (reduceFactoryMotion?.matches ? 0 : 6 * Math.cos(beat * Math.PI))
  const x = 965 + ((press?.x ?? 965) - 965) * Math.min(1, t * 3) * (1 - lift)
  const bottom = idle + (g - 58 - idle) * fall * (1 - lift)
  return { x, bottom, t }
}

// Compress the chassis against the deck until the rising platen releases it.
function underPress(f, w, press) {
  if (press.t < 0.8 || press.retract > 0.45 || !(f.pressed || onBelt(f))) return
  const g = H * 0.724
  const { x, bottom } = pressPose(press, g, beatAt(musicTime))
  if (Math.abs(x - f.x) > (press.boosted ? 230 : 150)) return
  const ratio = Math.min(1, (g - bottom) / (w * 1.08 + Math.max(0, -f.y)))
  ctx.translate(f.x, 0)
  ctx.scale(1 + 0.2 * (1 - ratio), ratio)
  ctx.translate(-f.x, 0)
}

// Draw the same physical part on the deck, in hand and in both directions of flight.
const propSprites = new Map()
function factoryProp(key, x, y, w, rotation) {
  if (key === 'burner' || typeof OffscreenCanvas === 'undefined')
    return paintProp(key, x, y, w, rotation)
  let image = propSprites.get(key)
  if (!image) {
    image = new OffscreenCanvas(256, 256)
    paintLayer(image.getContext('2d'), () => paintProp(key, 128, 228, 200, 0))
    propSprites.set(key, image)
  }
  ctx.save()
  ctx.translate(x, y - w * 0.5)
  ctx.rotate(rotation)
  ctx.drawImage(image, -0.64 * w, -0.64 * w, 1.28 * w, 1.28 * w)
  ctx.restore()
}
function paintProp(key, x, y, w, rotation) {
  ctx.save()
  ctx.translate(x, y - w * 0.5)
  ctx.rotate(rotation)
  ctx.scale(w / 100, w / 100)
  if (key === 'scrap') {
    // A broken pairing of cold steel and brass, still live at the axle.
    cog(-14, 10, 32, -0.33, cyan, 10)
    ctx.save()
    ctx.translate(12, 0)
    ctx.rotate(-0.16)
    for (let j = 0; j < 10; j++) {
      ctx.rotate(Math.PI / 5)
      alloy(-8, -43, 16, 19, true)
    }
    hub(0, 0, 38, '#b3d4db')
    hub(0, 0, 31, '#334d65')
    for (let j = 0; j < 6; j++) {
      ctx.rotate(Math.PI / 3)
      hub(0, -22, 7, '#102339')
    }
    hub(0, 0, 15, '#fdb251')
    hub(0, 0, 9, '#061724')
    ctx.restore()
  } else if (key === 'drum') {
    const red = ctx.createLinearGradient(-34, 0, 34, 0)
    for (const [i, c] of [
      '#52142a',
      '#d92627',
      '#ff7851',
      '#e62c20',
      '#931329',
      '#410d20',
    ].entries())
      red.addColorStop(i / 5, c)
    ctx.fillStyle = red
    ctx.fillRect(-34, -37, 68, 82)
    ctx.lineWidth = 4
    ctx.strokeStyle = '#260e21'
    ctx.strokeRect(-34, -37, 68, 82)
    for (const yy of [-41, -22, 20, 40]) alloy(-38, yy, 76, 8)
    leafOval(0, -40, 38, 7, 0, '#1c172a')
    leafOval(0, -41, 34, 5, 0, '#b94b3a')
    alloy(11, -48, 14, 7)
    oilMark(1)
  } else {
    alloy(-34, -9, 68, 51, true)
    alloy(-43, 34, 86, 13)
    alloy(-43, -16, 86, 13, false, true)
    for (let j = -2; j <= 2; j++) {
      alloy(j * 15 - 5, -24, 10, 10, true)
      ctx.fillStyle = '#ff8b18'
      ctx.fillRect(j * 12 - 3, 4, 6, 23)
      ctx.fillStyle = '#ffed81'
      ctx.fillRect(j * 12 - 2, 4, 4, 13 + 7 * Math.sin(time * 8 + j))
    }
  }
  ctx.restore()
}

function liveWire(x, y, u, v) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (let i = 1; i < 14; i++) {
    const j = reduceFactoryMotion?.matches ? 0 : 13 * Math.sin(time * 38 + i * 12.7 + i * i)
    ctx.lineTo(x + ((u - x) * i) / 14 + j, y + ((v - y) * i) / 14 - j)
  }
  ctx.lineTo(u, v)
  ctx.shadowBlur = compactScene ? 0 : 14
  ctx.shadowColor = cyan
  ctx.strokeStyle = '#48bfff'
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.strokeStyle = '#f0ffff'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

// One shape language across the whole line, independent of room lighting.
// Filled diamond = usable, horizontal slot = spent. Typing adds brackets.
function powerSocket(name, x, y) {
  const node = graph.select(name)[0]
  const focus = node && selected.has(node)
  ctx.save()
  ctx.translate(x, y)
  const ink = focus ? '#ffe280' : '#8cfff0'
  if (node) glow(0, 0, focus ? 65 : 32, ink)
  leafOval(0, 0, 20, 20, 0, '#080f20')
  leafOval(0, 0, 17, 17, 0, node ? ink : '#778394')
  leafOval(0, 0, 14, 14, 0, '#081124')
  ctx.fillStyle = node ? ink : '#b1b8c2'
  if (node) {
    ctx.save()
    ctx.rotate(Math.PI / 4)
    ctx.fillRect(-7, -7, 14, 14)
    ctx.restore()
  } else ctx.fillRect(-8, -2, 16, 4)
  if (focus) focusBrackets(29, 21)
  ctx.restore()
}
function focusBrackets(x, y) {
  ctx.save()
  ctx.beginPath()
  for (const s of [-1, 1]) {
    ctx.moveTo(s * (x - 10), -y)
    ctx.lineTo(s * x, -y)
    ctx.lineTo(s * x, y)
    ctx.lineTo(s * (x - 10), y)
  }
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#071326'
  ctx.lineWidth = 9
  ctx.stroke()
  ctx.strokeStyle = '#ffe280'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.restore()
}

function overheadWorks(p, g, beat, controls) {
  const lit = (n) => graph.select(n).length > 0
  // Simple pulse machines share a fixture until given bespoke art.
  for (const name of controls) {
    const control = catalog.controls[name]
    if (!control.hit) continue
    const x = control.x,
      y = g * 0.48
    const node = graph.select(name)[0]
    const ready = node && (!control.requires || graph.index.get(control.requires)?.size)
    const color = ready ? control.hit.color || cyan : '#465263'
    alloy(x - 14, 0, 28, y, true)
    cog(x, y, 58, reduceFactoryMotion?.matches ? 0 : beat * 0.26, gold, 14)
    hub(x, y, 37, color)
    if (ready) glow(x, y, 55, color)
    if (node && selected.has(node)) {
      ctx.save()
      ctx.translate(x, y)
      focusBrackets(64, 64)
      ctx.restore()
    }
  }
  if (controls.includes('fan')) {
    const dir = p.fan ? 1 : -1,
      active = p.fan || lit('fan')
    ctx.save()
    if (!active) ctx.globalAlpha = 0.32
    ctx.translate(420, g * 0.49)
    cog(0, 0, 124, 0, gold, 24)
    hub(0, 0, 102, '#09162a')
    ctx.save()
    if (active && (!reduceFactoryMotion?.matches || p.fan))
      ctx.rotate(beat * dir * (p.fan ? 1.8 : 0.66))
    for (let i = 0; i < 7; i++) {
      ctx.rotate((2 * Math.PI) / 7)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(22, -96, 70, -55)
      ctx.lineTo(81, -18)
      ctx.quadraticCurveTo(47, -34, 0, 10)
      ctx.fillStyle = active ? '#51bac7' : '#41536a'
      ctx.fill()
      ctx.strokeStyle = active ? '#bcffff' : '#627384'
      ctx.lineWidth = 3
      ctx.stroke()
    }
    ctx.restore()
    for (const r of [45, 68, 91]) {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.strokeStyle = '#101429bc'
      ctx.lineWidth = 5
      ctx.stroke()
    }
    hub(0, 0, 26, active ? cyan : '#394153')
    if (active) {
      ctx.scale(dir, 1)
      for (const y of [-38, 4, 50]) {
        ctx.beginPath()
        ctx.moveTo(94, y)
        for (let j = 0; j <= 110; j += 4)
          ctx.lineTo(
            94 + j,
            y + Math.sin(j * 0.075 - (reduceFactoryMotion?.matches ? 0 : time * 10) + y) * j * 0.1
          )
        ctx.strokeStyle = dir > 0 ? cyan : gold
        ctx.lineWidth = 6
        ctx.stroke()
        hub(94, y, 6, gold)
      }
    }
    ctx.restore()
    powerSocket('fan', 420, g * 0.49)
    const s = p.returning
    if (s) {
      const x = s.x + (s.caster.x - s.x) * s.t,
        y = g + s.y + (s.caster.y - 65 - s.y) * s.t
      glow(x, y, 65, '#ff3344')
      hub(x, y, 20, '#ff452a')
      glow(x, y, 24, cyan)
    }
  }
  if (controls.includes('magnet')) {
    const active = p.lift || lit('magnet')
    ctx.save()
    const y = g * 0.41 + (p.lift ? 28 * Math.sin(p.lift.t * Math.PI) : 0)
    if (!active) ctx.globalAlpha = 0.32
    const trolley = p.lift?.x ?? 725
    ctx.translate(trolley, y)
    alloy(-16, -g, 32, g - 52, true)
    alloy(-44, -96, 88, 36, false, true)
    ctx.beginPath()
    ctx.arc(0, 0, 64, Math.PI, 2 * Math.PI)
    for (const [width, color] of [
      [53, '#0c1024'],
      [45, '#9b2434'],
      [33, '#f64a38'],
      [6, '#ffae63'],
    ]) {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.stroke()
    }
    for (const side of [-64, 64]) {
      alloy(side - 24, -5, 48, 53, true)
      alloy(side - 29, 36, 58, 14, false, true)
      if (active) {
        glow(side, 52, 40, cyan)
        ctx.fillStyle = cyan
        ctx.fillRect(side - 23, 49, 46, 5)
        for (let i = 0; i < 3; i++) {
          const t = ((reduceFactoryMotion?.matches ? 0 : beat * 0.5) + i * 0.12) % 1
          const y = 65 + 106 * (1 - Math.sin(t * Math.PI))
          cog(side + (i - 1) * 25, y, 10, t * 6, gold, 7)
        }
      }
    }
    ctx.restore()
    powerSocket('magnet', trolley, y - 66)
    if (p.lift)
      for (const f of p.lift.group) if (f.magnetized) liveWire(trolley, y + 52, f.x, g + f.y - 70)
  }
  if (controls.includes('coil')) {
    const y = g * 0.46,
      active = p.arc || lit('coil')
    ctx.save()
    if (!active) ctx.globalAlpha = 0.32
    alloy(618, -10, 44, y + 10, true)
    for (let i = 0; i < 6; i++) alloy(580 + i * 4, y - 133 + i * 18, 120 - i * 8, 15, false, true)
    hub(640, y, 39, active ? cyan : '#41536a')
    if (active) {
      glow(640, y, reduceFactoryMotion?.matches ? 70 : 70 + 10 * Math.sin(beat * 6), cyan)
      if (!p.arc) {
        const conductor = foes.find((f) => onLine(f) && f.wet > 0)
        if (conductor) flow(640, y + 42, conductor.x, g + conductor.y - 110, cyan, beat)
        else if (lit('coil')) breaker(640, y + 64, false, true)
      }
      if (p.arc) for (const [x, v] of p.arcs) liveWire(640, y, x, g + v)
      else if (p.steam > 0 && beat % 1 < 0.45) liveWire(640, y, 290, g - 194)
      else if (!reduceFactoryMotion?.matches && beat % 4 < 0.25) liveWire(640, y, 570, y - 119)
    }
    ctx.restore()
    powerSocket('coil', 640, y)
  }
}

// Two hinged links keep each lamp bolted to its shelf as it dips and swivels.
function inspectionLamp(x, y, side, b, light) {
  const swing = Math.sin(b * Math.PI),
    dip = ((1 + Math.cos(b * Math.PI * 2)) / 2) ** 2
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(side, 1)
  alloy(-37, -6, 74, 13)
  alloy(-21, -15, 42, 10, false, true)
  ctx.translate(0, -15)
  const elbow = -0.64 + 0.23 * swing - 0.32 * dip
  ctx.rotate(elbow)
  for (const i of [-8, 5]) alloy(i, -46, 5, 46, true)
  hub(0, 0, 10, '#c27c42')
  ctx.translate(0, -46)
  const reach = 0.74 + 0.25 * swing + 0.38 * dip
  ctx.rotate(reach - elbow)
  alloy(-7, -51, 14, 51, true, true)
  hub(0, 0, 11, '#8997ac')
  ctx.translate(0, -51)
  ctx.rotate(0.26 + 0.32 * dip + 0.18 * Math.sin((b * Math.PI) / 2) - reach)
  // A flared enamel shade and two blinking lenses.
  const beam = ctx.createLinearGradient(0, 15, 0, 83)
  beam.addColorStop(0, light + '54')
  beam.addColorStop(1, light + '00')
  ctx.fillStyle = beam
  ctx.beginPath()
  ctx.moveTo(-2, 13)
  ctx.lineTo(27, 9)
  ctx.lineTo(83, 83)
  ctx.lineTo(-16, 83)
  ctx.fill()
  alloy(-19, -22, 23, 9, false, true)
  ctx.beginPath()
  ctx.moveTo(-28, 12)
  ctx.lineTo(-21, -13)
  ctx.quadraticCurveTo(-3, -21, 17, -14)
  ctx.lineTo(32, 12)
  ctx.closePath()
  ctx.fillStyle = '#be5429'
  ctx.strokeStyle = '#120f21'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.fill()
  alloy(-31, 9, 65, 7, false, true)
  hub(-21, 0, 9, '#667698')
  leafOval(7, -1, 22, 12, 0, '#0c1826')
  const blink = Math.cos((b * Math.PI) / 4) > 0.991
  for (const i of [-1, 15]) leafOval(i, -1, 4, blink ? 1 : 7, 0, light)
  glow(9, 16, 15 + dip * 9, light)
  ctx.restore()
}

function springGauge(x, y, b, light) {
  const backbeat = (1 - Math.cos(b * 2 * Math.PI)) / 2
  const lift = 32 + 27 * backbeat ** 2
  ctx.save()
  ctx.translate(x, y)
  alloy(-25, -4, 50, 10)
  ctx.rotate(0.26 * Math.sin(b * Math.PI))
  alloy(-5, -lift, 10, lift, true)
  for (let i = 1; i <= 4; i++) alloy(-12, (-i * (lift - 10)) / 5, 24, 5, false, true)
  ctx.translate(0, -lift - 11)
  hub(0, 0, 30, '#f9d697')
  ctx.fillStyle = '#452e3c'
  for (let i = -3; i <= 3; i++) {
    ctx.save()
    ctx.rotate(i * 0.49)
    ctx.fillRect(-1.5, -21, 3, 6)
    ctx.restore()
  }
  ctx.save()
  ctx.rotate(-1.1 + backbeat * 2.35)
  ctx.fillStyle = '#da3935'
  ctx.fillRect(-2, -18, 4, 23)
  ctx.restore()
  hub(0, 0, 6, '#34172a')
  for (const side of [-1, 1]) hub(side * 27, 1, 7, light)
  ctx.restore()
}

const reduceFactoryMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
function factoryBand(g, beat, id, controls) {
  const b = reduceFactoryMotion?.matches ? 0.25 : beat
  const crown = id === 6
  const light = crown ? '#ffb4eb' : '#ffe19a'
  const rail = g * 0.69
  ctx.save()
  ctx.globalAlpha = compactScene ? 0.42 : progress.opening?.active ? 0.78 : 1
  // The fan needs the left bay for its ribbons. Move that lamp inboard.
  const left = controls.includes('fan') ? 573 : 263
  const size = Math.min(1, g / 580)
  for (const side of [1, -1]) {
    const x = side === 1 ? left : 1180
    ctx.save()
    ctx.translate(x, rail + 8)
    ctx.scale(size, size)
    inspectionLamp(0, 0, side, b + (side === 1 ? 0 : 1), light)
    ctx.restore()
  }
  const center = controls.includes('magnet') ? 900 : controls.includes('fan') ? 812 : 486
  ctx.translate(center, rail + 8)
  ctx.scale(size, size)
  for (let i = 0; i < (crown ? 3 : 2); i++) springGauge(82 * i, 0, b - i * 0.16, light)
  ctx.restore()
}

// Let a player follow a physical connection before spending either endpoint.
function drawPlant(p, g, beat) {
  const stage = stages[level]
  const reduced = reduceFactoryMotion?.matches
  const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.cos(beat * Math.PI * 2)
  ctx.save()
  if (stage.floors) {
    const t = p.ascent || 0
    const scroll = reduced ? 0 : (1 - Math.cos(t * Math.PI)) * 360
    for (const x of [70, 1370]) {
      alloy(x - 24, -5, 48, g + 5, true)
      for (let y = (scroll % 120) - 120; y < g; y += 120) {
        alloy(x - 31, y, 62, 25, false, true)
        hub(x, y + 12, 9, '#432742')
      }
    }
    for (let i = 0; i < 3; i++) {
      const y = g * 0.54 - 52 * i
      hub(1298, y, 21, p.floor === i ? gold : '#37415d')
      if (i === p.floor) glow(1298, y, 40, gold)
    }
    if (t) {
      ctx.fillStyle = '#061428ac'
      ctx.fillRect(100, 0, 1240, g)
      for (let i = -1; i < 4; i++) alloy(95, i * 240 + (scroll % 240), 1250, 24)
      ctx.fillStyle = gold
      ctx.font = 'bold 80px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('▲  0' + (p.floor + 2), 720, g * 0.57)
    }
  }
  if (stage.hydraulic) {
    const y = g * 0.32,
      live = graph.select('piston').length
    ctx.save()
    if (!live) ctx.globalAlpha = 0.36
    alloy(282, y, 23, g - y - 110, true, true)
    alloy(282, y, 688, 22, false, true)
    const feeding = graph.select('valve').length
    const charge = p.pressurized ? (reduced ? 1 : Math.min(1, (p.age - p.sealedAt) * 1.8)) : 0
    const pressure = p.pressurized ? charge : feeding ? 0.1 + 0.12 * pulse : 0
    if (live) {
      const cy = y + 11
      if (feeding || p.pressurized) flow(294, g - 205, 294, cy, cyan, beat)
      if (feeding) steamJet(509, cy - 10, reduced ? 0.3 : time, 0.49)
      flow(294, cy, 484, cy, feeding || p.pressurized ? cyan : null, beat)
      flow(534, cy, 868, cy, null, beat)
      if (charge) flow(534, cy, 534 + 334 * charge, cy, gold, beat)
      breaker(509, cy, p.pressurized, feeding)
      if (charge) glow(720, cy, 86 * charge, gold)
    }
    hub(720, y + 10, 52, '#172839')
    ctx.translate(720, y + 10)
    for (let i = 0; i <= 12; i++) {
      ctx.save()
      ctx.rotate((i / 12 - 0.5) * Math.PI * 1.35)
      ctx.fillStyle = i > 8 ? '#ff7850' : cyan
      ctx.fillRect(-2, -36, 4, 10)
      ctx.restore()
    }
    ctx.rotate((pressure - 0.5) * Math.PI * 1.35)
    ctx.fillStyle = gold
    ctx.fillRect(-3, -31, 6, 34)
    hub(0, 0, 9, gold)
    ctx.restore()
  }
  if (p.shared) {
    const y = g * 0.28,
      junction = p.controls.includes('magnet') ? 570 : 690
    for (const [name, x] of [
      ['fan', 420],
      p.controls.includes('magnet') ? ['magnet', 725] : ['piston', 965],
    ]) {
      const on = p.branch === name
      ctx.beginPath()
      ctx.moveTo(junction, y)
      ctx.lineTo(x, y)
      ctx.lineTo(x, g * 0.48)
      ctx.lineWidth = 15
      ctx.strokeStyle = '#080d1a'
      ctx.stroke()
      ctx.lineWidth = 5
      ctx.strokeStyle = on ? cyan : '#46455c'
      ctx.stroke()
      flow(junction, y, x, y, on ? gold : p.branch ? null : cyan, beat)
      if (p.branch && !on) breaker((junction + x) / 2, y, false, false)
    }
    ctx.save()
    ctx.translate(junction - 690, 0)
    alloy(625, y - 22, 130, 44)
    ctx.fillStyle = '#0c1527'
    ctx.fillRect(640, y - 15, 100, 30)
    ctx.fillStyle = p.branch ? '#804b39' : gold
    for (const x of [643, 704]) ctx.fillRect(x, y - 4, 33, 8)
    if (!p.branch) {
      ctx.fillRect(670, y - 4, 40, 8)
      glow(690, y, 46, gold)
    }
    ctx.restore()
  }
  if (stage.salvage) {
    ctx.save()
    ctx.globalAlpha = 0.48
    for (let i = 0; i < 19; i++) {
      const x = 300 + i * 58
      cog(x, g - 29 - 24 * Math.sin(i * 15), 32 + ((i * 7) % 29), i, '#9b7952', 10)
    }
    ctx.restore()
  }
  if (p.controls.includes('assembly')) drawReplicator(p, g, beat)
  if (p.controls.includes('radio')) {
    const y = g * 0.43,
      f = hackTarget(),
      live = graph.select('radio').length
    ctx.save()
    if (!live) ctx.globalAlpha = 0.3
    alloy(522, 0, 26, y, true)
    alloy(489, y - 47, 92, 68, false, true)
    for (const side of [-1, 1]) {
      hub(535 + side * 35, y - 30, 6, gold)
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        const a = side === 1 ? 0 : Math.PI
        ctx.arc(535, y, 65 + i * 20, a - 0.66, a + 0.66)
        ctx.strokeStyle = cyan
        ctx.lineWidth = 4
        ctx.globalAlpha = live ? 0.38 + 0.6 * (reduced ? 0.6 : 1 - ((beat - i / 3 + 10) % 1)) : 0.1
        ctx.stroke()
      }
    }
    ctx.restore()
    powerSocket('radio', 535, y)
    if (f && live) {
      const fy = g + f.y - (f.role === 'bot' ? 165 : 126)
      if (selected.has(graph.select('radio')[0])) flow(535, y + 24, f.x, fy, cyan, beat)
      for (const [x, v] of [
        [535, y - 31],
        [f.x, fy],
      ]) {
        glow(x, v, 20 + pulse * 18, cyan)
        hub(x, v, 6 + pulse * 4, cyan)
      }
    }
  }
  if (p.ally) {
    const a = p.ally,
      y = g - (a.role === 'bot' ? 0 : 112)
    glow(a.x, y - 65, 114, cyan)
    ctx.save()
    ctx.translate(a.x, y)
    ctx.scale(-1, 1)
    drawMachine(a.role, 0, 0, 138, beat * 3)
    ctx.restore()
    for (let i = 0; i < a.rounds; i++) hub(a.x - 20 + i * 20, y - 145, 8, cyan)
    if (a.flash) liveWire(a.x + 50, y - 66, a.aim[0], g + a.aim[1])
  }
  ctx.restore()
}
function drawReplicator(p, g, beat) {
  const y = Math.max(182, g - 324)
  if (p.controls.includes('magnet')) {
    alloy(685, 115, 571, 26, false, true)
    if (p.printing && (graph.select('magnet').length || p.lift))
      flow(740, 128, 1120, 128, gold, beat)
    else for (let i = 0; i < 7; i++) hub(740 + i * 80, 128, 7, '#728498')
  }
  ctx.save()
  ctx.translate(1210, y)
  if (!p.printing) ctx.globalAlpha = 0.34
  alloy(-102, -g, 204, g - 92, true)
  alloy(-119, -99, 238, 140)
  ctx.fillStyle = '#090d1e'
  ctx.fillRect(-102, -86, 204, 120)
  for (const s of [-1, 1]) {
    cog(
      s * 76,
      -60,
      32,
      reduceFactoryMotion?.matches || !p.printing ? 0 : s * beat * 1.57,
      '#ffb444',
      11
    )
    alloy(s * 110 - 16, -53, 32, 105, true, true)
  }
  if (p.printing) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(-88, -68, 176, 109)
    ctx.clip()
    glow(0, -6, 100, '#f47339')
    drawMachine('bot', 0, 54, 132, 0)
    ctx.fillStyle = '#111828'
    ctx.fillRect(-90, -65, 180, 105 * (1 - p.cycle))
    ctx.fillStyle = gold
    ctx.fillRect(-90, 38 - 105 * p.cycle, 180, 4)
    ctx.restore()
  }
  alloy(-113, 30, 226, 21, false, true)
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = p.printing && i < p.cycle * 8 ? gold : '#151c2d'
    ctx.fillRect(-101 + i * 26, 35, 18, 11)
  }
  ctx.restore()
  const shield = graph.select('cable').length > 0
  if (p.printing) {
    const cy = y + 74
    flow(1044, cy + 96, 1044, cy, shield ? cyan : null, beat)
    flow(1044, cy, 1210, cy, shield ? cyan : null, beat)
    powerSocket('cable', 1044, cy)
    if (shield) {
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(1082, y - 108, 256, 166, 35)
      ctx.fillStyle = p.blocked > 0 ? '#62eaff55' : '#269cfd26'
      ctx.fill()
      ctx.strokeStyle = cyan
      ctx.lineWidth = p.blocked > 0 ? 8 : 4
      ctx.stroke()
      ctx.clip()
      ctx.strokeStyle = '#7edaff66'
      ctx.lineWidth = 2
      for (let i = 0; i < 10; i++) {
        ctx.beginPath()
        ctx.moveTo(1030 + i * 41, y + 60)
        ctx.lineTo(1120 + i * 41, y - 110)
        ctx.stroke()
      }
      ctx.restore()
    } else breaker(1125, cy, false, false)
  }
  if (shield) {
    ctx.save()
    ctx.translate(1210, y - 87)
    hub(0, 0, 23, '#0c2542')
    ctx.strokeStyle = cyan
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, -3, 8, Math.PI, 2 * Math.PI)
    ctx.stroke()
    ctx.fillStyle = cyan
    ctx.fillRect(-11, -3, 22, 14)
    if (selected.has(graph.select('assembly')[0])) focusBrackets(27, 25)
    ctx.restore()
  } else powerSocket('assembly', 1210, y - 87)
  if (p.projectile) {
    const { x, y: start, noun, t } = p.projectile
    factoryProp(
      noun,
      x + (1210 - x) * t,
      (g + start) * (1 - t) + (y + 42) * t - 440 * t * (1 - t),
      90,
      t * 8
    )
  }
}

// Direction survives reduced motion. A diagonal contact leaves a visible gap.
function flow(x, y, u, v, ink, beat) {
  const length = Math.hypot(u - x, v - y)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(v - y, u - x))
  ctx.fillStyle = '#071322'
  ctx.fillRect(0, -8, length, 16)
  ctx.fillStyle = ink || '#47536a'
  ctx.fillRect(0, -2, length, 4)
  if (ink) {
    const phase = reduceFactoryMotion?.matches ? 0.5 : beat % 1
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    for (let i = phase * 52; i < length - 9; i += 52) {
      ctx.beginPath()
      ctx.moveTo(i, -7)
      ctx.lineTo(i + 8, 0)
      ctx.lineTo(i, 7)
      ctx.stroke()
    }
  }
  ctx.restore()
}
function breaker(x, y, closed, live) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = '#101829'
  ctx.fillRect(-28, -13, 56, 26)
  ctx.beginPath()
  ctx.moveTo(-20, 0)
  ctx.lineTo(closed ? 20 : 11, closed ? 0 : -26)
  ctx.lineWidth = 7
  ctx.strokeStyle = closed ? gold : live ? '#ff8b57' : '#8694a8'
  ctx.stroke()
  hub(-20, 0, 9, closed ? gold : live ? cyan : '#8594af')
  hub(20, 0, 9, closed ? gold : '#8594af')
  ctx.restore()
}
function drawKingWorks(f) {
  const beat = beatAt(musicTime),
    stopped = reduceFactoryMotion?.matches
  ctx.save()
  ctx.translate(f.x, f.y)
  const wet = f.wet > 0
  // The drive and winding occupy different corners of the silhouette.
  hub(-66, -68, 38, '#142339')
  if (f.rotor) {
    cog(-66, -68, 34, stopped ? 0 : f.stride * 0.45, gold, 12)
    if (selected.has(graph.select('rotor')[0])) {
      ctx.save()
      ctx.translate(-66, -68)
      focusBrackets(39, 39)
      ctx.restore()
    }
  } else breaker(-66, -68, false, false)
  if (f.dynamo) {
    alloy(37, -176, 52, 54)
    for (let i = 0; i < 4; i++) alloy(33, -174 + i * 12, 60, 9, false, true)
    hub(62, -150, 22, wet ? cyan : '#ff8055')
    if (!orb && orbTimer < 1.6) {
      const charge = Math.min(1, 1 - orbTimer / 1.6)
      const hue = wet ? cyan : '#ff703e'
      glow(62, -150, 38 + charge * 24, hue)
      ctx.beginPath()
      ctx.arc(62, -150, 30, -Math.PI / 2, Math.PI * (2 * charge - 0.5))
      ctx.strokeStyle = '#0a1325'
      ctx.lineWidth = 9
      ctx.stroke()
      ctx.strokeStyle = hue
      ctx.lineWidth = 5
      ctx.stroke()
      hub(62, -150, 5 + charge * 9, '#fff6d2')
    }
    if (wet) liveWire(40, -168, 88, -132)
    if (f.leaking || graph.select('coolant').length) {
      alloy(12, -198, 19, 51, true)
      ctx.fillStyle = wet ? '#89ffff' : '#38baff'
      ctx.fillRect(16, -192, 11, wet ? 8 : 40)
      if (wet)
        for (let i = 0; i < 3; i++)
          hub(20, -145 + (((stopped ? 0 : beat * 28) + i * 14) % 42), 4, cyan)
    }
    if (['coolant', 'dynamo'].some((n) => selected.has(graph.select(n)[0]))) {
      ctx.save()
      ctx.translate(52, -153)
      focusBrackets(47, 44)
      ctx.restore()
    }
  } else breaker(62, -150, false, false)
  ctx.restore()
}
function drawArmor(f, x, y, width) {
  ctx.save()
  ctx.translate(x, y)
  // Two armored segments sit directly on the protected part of the health bar.
  for (let i = 0; i < Number(f.rotor) + Number(f.dynamo); i++) {
    const x = -width / 2 + (i * width) / 4
    alloy(x, -4, width / 4 - 1, 15, false, f.rotor && i === 0)
    hub(x + width / 8, 3, 5, f.rotor && i === 0 ? gold : cyan)
  }
  ctx.restore()
}
