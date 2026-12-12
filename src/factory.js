// Three depths of machinery share the music clock. Only the working line
// follows the combat camera and the direction of the player's drive.
function alloy(x, y, w, h, vertical = false, brass = false) {
  const grad = ctx.createLinearGradient(x, y, x + (vertical ? w : 0), y + (vertical ? 0 : h))
  const colors = brass
    ? ['#442331', '#ffb04a', '#fff3a7', '#cc6b22', '#713529', '#321b26', '#b36128']
    : ['#121427', '#667698', '#c0d3d7', '#576883', '#283451', '#0e1124', '#445070']
  for (const [i, t] of [0, 0.09, 0.16, 0.29, 0.58, 0.91, 1].entries())
    grad.addColorStop(t, colors[i])
  ctx.fillStyle = grad
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = '#090d1e'
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, w, h)
}
function hub(x, y, r, ink) {
  leafOval(x, y, r, r, 0, '#090d1e')
  leafOval(x, y, r * 0.79, r * 0.79, 0, ink)
  leafOval(x, y - r * 0.36, r * 0.47, r * 0.21, 0, '#ffffff77')
}
function cog(x, y, r, angle, light, teeth = 20) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(r / 100, r / 100)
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
    alloy(-8, 12, 16, 63, true)
    hub(0, 81, 4, '#ffb554')
  }
  hub(0, 0, 35, '#825234')
  hub(0, 0, 25, '#363859')
  hub(0, 0, 13, light)
  ctx.restore()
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
  // Triangular steel spans and a suspended return track.
  ctx.strokeStyle = '#15182d'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(0, 28)
  for (let i = 0; i < length; i += 92) {
    ctx.lineTo(i + 46, 59)
    ctx.lineTo(i + 92, 28)
  }
  ctx.stroke()
  alloy(0, 56, length, 8)
  alloy(0, 1, length, 27)
  for (let i = -2; i < length / 37 + 2; i++) {
    ctx.fillStyle = '#101426'
    ctx.fillRect(i * 37 + (offset % 37), 0, 4, 10)
    hub(i * 37, 18, 8, '#718498')
  }
  for (let i = 0; i < length; i += 115) {
    ctx.fillStyle = light
    ctx.fillRect(i, 29, 53, 3)
  }
  ctx.restore()
}
function steamJet(x, y, age, strength) {
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let j = 0; j < 15; j++) {
    const t = (age * 1.35 + j / 15) % 1
    ctx.globalAlpha = (1 - t) * 0.67 * strength
    const radius = 12 + 54 * t
    const dx = Math.sin(j * 438) * t * 42
    leafOval(x + dx, y - t * 205 * strength, radius * 0.87, radius, 0, '#defaff44')
    glow(x + dx, y - t * 205 * strength, radius, '#defaff')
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
function driveWorks(id, g, beat, color, p) {
  const spin = (beat * Math.PI) / 8
  const pan = phase === 'walking' ? 0 : camera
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
  rollerLine(-90, g * 0.48, 1680, beat * 37, color, id === 5 ? 0.09 : -0.069, id === 5)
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
  rollerLine(-80, g * 0.69, 1620, -beat * 65, color, 0.016, id === 5)
  const haze = ctx.createLinearGradient(0, g * 0.25, 0, g)
  haze.addColorStop(0, '#09162a18')
  haze.addColorStop(0.68, ['#08417078', '#55143377', '#32135a80'][id - 4])
  haze.addColorStop(1, '#0c10217a')
  ctx.fillStyle = haze
  ctx.fillRect(-120, -10, 1680, g + 10)
  for (const side of [-1, 1]) {
    const x = side < 0 ? -42 : 1482,
      y = g * 0.63
    const radius = id === 6 ? 231 : 174
    const a = side * (p ? p.travel / -102 : spin)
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
  if (id !== 4) {
    const press = p?.press
    const { x, bottom, t } = pressPose(press, g, beat)
    if (t > 0 && t < 1) {
      ctx.fillStyle = '#ff751b33'
      ctx.fillRect(x - 150, bottom, 300, g - bottom)
      ctx.fillStyle = '#ffb846'
      ctx.fillRect(x - 150, g - 7, 300, 7)
    }
    hydraulic(x, bottom, 280, color, !p || !!graph.select('piston').length || !!press)
    // Steam main and red handwheel.
    alloy(-105, g - 104, 540, 29, false, true)
    alloy(426, g - 104, 28, 106, true, true)
    hub(440, g - 90, 23, '#8d562b')
    for (const xx of [204, 365, 414]) alloy(xx - 8, g - 111, 16, 44, true)
    alloy(271, g - 185, 37, 190, true, true)
    alloy(262, g - 192, 55, 26)
    ctx.save()
    ctx.translate(290, g - 94)
    ctx.rotate((p?.steam || 0) * 3)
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
    if (!p || graph.select('valve').length) {
      steamJet(290, g - 194, time, 0.64)
      glow(290, g - 94, 17, gold)
    }
    if (p?.steam > 0)
      for (let i = 0; i < 7; i++)
        steamJet(290 + i * 176, g - 8, time + i, Math.min(1.7, p.steam * 3))
  }
  ctx.restore()
  // Glowing welding spatter falls in short showers from the upper track.
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let j = 0; j < 43; j++) {
    const t = ((beat + 64 + j * 0.015) % 4) / 4
    const x = 479 + Math.sin(j * 56) * t * 179
    const y = g * (id === 5 ? 0.57 : 0.42) + t * t * 430
    ctx.globalAlpha = (1 - t) ** 2
    ctx.fillStyle = j % 2 ? gold : '#ff7228'
    ctx.fillRect(x, y, 3, 4 + t * 19)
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
  const offset = p?.travel ?? -beat * 40
  ctx.save()
  ctx.drawImage(img, 0, [1, 342, 684][id - 4], 1536, 334, -38 - pan * 0.16, -6, 1516, g + 7)
  driveWorks(id, g, beat, color, p)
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
    ctx.fillStyle = p?.reverse > 0 ? cyan : p?.jam > 0 ? '#ff3e27' : '#ffb640'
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
  for (let i = -1; i < 13; i++) {
    const x = i * 122
    ctx.globalAlpha = 0.75
    cog(x, 93, 61, offset / 61, color, 14)
  }
  ctx.globalAlpha = 1
  alloy(-200, 115, 1840, 23)
  for (let i = 0; i < 6; i++) {
    const x = i * 288
    hub(x, 116, 14, color)
    ctx.globalAlpha = 0.23 + 0.15 * Math.cos(beat * Math.PI * 2)
    glow(x, 110, 89, color)
  }
  ctx.restore()
}

function pressPose(press, g, beat) {
  const t = press?.t || 0
  const fall = Math.max(0, (t - 0.58) / 0.42) ** 2
  const lift = Math.min(1, (press?.retract || 0) / 0.68)
  const idle = g * 0.33 + 10 * Math.cos(beat * Math.PI)
  const x = 965 + ((press?.x ?? 965) - 965) * Math.min(1, t * 3) * (1 - lift)
  const bottom = idle + (g - 58 - idle) * fall * (1 - lift)
  return { x, bottom, t }
}

// Compress the chassis against the deck until the rising platen releases it.
function underPress(f, w, press) {
  if (press.t < 0.8 || press.retract > 0.45 || !(f.pressed || onBelt(f))) return
  const g = H * 0.724
  const { x, bottom } = pressPose(press, g, beatAt(musicTime))
  if (Math.abs(x - f.x) > 150) return
  const ratio = Math.min(1, (g - bottom) / (w * 1.08 + Math.max(0, -f.y)))
  ctx.translate(f.x, 0)
  ctx.scale(1 + 0.2 * (1 - ratio), ratio)
  ctx.translate(-f.x, 0)
}

// Draw the same physical part on the deck, in hand and in both directions of flight.
function factoryProp(key, x, y, w, rotation) {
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
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = '#ffdc59'
    ctx.fillRect(-12, -12, 24, 24)
    ctx.rotate(-Math.PI / 4)
    ctx.fillStyle = '#291526'
    ctx.beginPath()
    ctx.moveTo(0, -11)
    ctx.bezierCurveTo(-3, -6, -13, 7, 0, 9)
    ctx.bezierCurveTo(13, 7, 3, -6, 0, -11)
    ctx.fill()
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
