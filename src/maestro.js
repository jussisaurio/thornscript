function quaver(x, y, size, tilt, ink) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(size, size)
  leafOval(0, 0, 5.5, 3.8, -0.4, ink)
  ctx.strokeStyle = ink
  ctx.lineWidth = 2.3
  ctx.beginPath()
  ctx.moveTo(4, -1)
  ctx.lineTo(4, -19)
  ctx.bezierCurveTo(5, -13, 15, -14, 10, -6)
  ctx.stroke()
  ctx.restore()
}
function scoreRibbon(ground) {
  const b = beatAt(musicTime),
    d = distance * 0.15
  const curve = (x) =>
    ground * 0.5 +
    ground * 0.081 * Math.sin((x + d) / 185 + b * 0.23) +
    11 * Math.cos(x / 115 - b * 0.6)
  const space = Math.min(9, ground * 0.016)
  ctx.save()
  const wash = ctx.createLinearGradient(0, 0, 1440, 0)
  ;[0, 0.21, 0.08, 0.23, 0].forEach((opacity, i) =>
    wash.addColorStop(i / 4, 'rgba(255,244,169,' + opacity + ')')
  )
  ctx.lineWidth = 1.5
  ctx.strokeStyle = wash
  ctx.beginPath()
  for (let k = -2; k <= 2; k++) {
    ctx.moveTo(0, curve(0) + k * space)
    for (let x = 12; x <= 1440; x += 12) ctx.lineTo(x, curve(x) + k * space)
  }
  ctx.stroke()
  const pitch = [2, 0, -1, -3, 1, 2, -1, 0, 3, -2, 0, 2]
  for (let i = 0; i < 24; i++) {
    const x = ((i * 67 + 1608000 - d - b * 18) % 1608) - 84
    if (x < 10 || x > 1430) continue
    const y = curve(x) + (pitch[i % pitch.length] * space) / 2
    const accent = Math.max(0, Math.cos(((b - i) * Math.PI) / 2)) ** 5
    ctx.globalAlpha = (0.28 + 0.47 * accent) * Math.min(1, x / 200, (1440 - x) / 200)
    glow(x, y, 15 + accent * 12, '#ffcd58')
    quaver(x, y, space * 0.119, Math.atan((curve(x + 4) - curve(x - 4)) / 8), '#fffbc5')
  }
  ctx.restore()
}
function melodyTrail(x, y) {
  ctx.save()
  for (let i = 0; i < 3; i++) {
    const u = ((beatAt(musicTime) + 3) / 3 + i / 3) % 1
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.95
    const a = x + 18 + u * 43 + 8 * Math.sin(u * 7),
      h = y - 16 - u * 75
    glow(a, h, 15, cyan)
    quaver(a, h, 0.79, 0.18, '#112947')
    quaver(a, h - 1, 0.69, 0.18, '#fff09c')
  }
  ctx.restore()
}
