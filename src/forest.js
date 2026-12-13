// Midground foliage and canopy performers share the music clock. All positions
// are in parallax layers, outside the targetable scene graph.
function leafOval(x, y, w, h, angle, fill, pen = ctx) {
  pen.fillStyle = fill
  pen.beginPath()
  pen.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
  pen.fill()
}
function perchOwl(x, y, b, scale, night) {
  const u = b - Math.floor(b),
    lift = Math.sin(u * Math.PI) ** 2
  const side = Math.sin(b * Math.PI),
    flap = Math.sin(2 * Math.PI * b)
  const coat = night ? '#442552' : '#103d43',
    trim = night ? '#c088db' : '#55b49f'
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  for (const s of [-1, 1]) leafOval(s * 6, 0, 5, 2.4, 0, '#ffb560')
  ctx.translate(0, -lift * 7)
  ctx.rotate(side * 0.27)
  for (const s of [-1, 1]) {
    ctx.save()
    ctx.translate(s * 12, -12)
    ctx.scale(s, 1)
    ctx.rotate(-0.25 - flap * 0.85)
    for (let i = 0; i < 3; i++)
      leafOval(9, 4 * i, 15 - i * 2.3, 4, -0.23 + i * 0.18, i === 0 ? trim : coat)
    ctx.restore()
  }
  leafOval(0, -12, 13, 14, 0, coat)
  leafOval(0, -9, 8, 7, 0, trim)
  ctx.translate(0, -24 + 3 * flap)
  ctx.rotate(-side * 0.48)
  for (const s of [-1, 1]) {
    ctx.fillStyle = coat
    ctx.beginPath()
    ctx.moveTo(s * 5, -8)
    ctx.lineTo(s * 19, -18)
    ctx.lineTo(s * 15, 2)
    ctx.fill()
  }
  leafOval(0, 0, 17, 13, 0, coat)
  for (const s of [-1, 1]) {
    leafOval(s * 7, 0, 8, 7.5, s * 0.4, trim)
    leafOval(s * 7, 0, 6, 5.6, 0, '#ffed97')
    leafOval(s * 7 + side, 0, 3.8, 4, 0, '#142131')
    leafOval(s * 7 + side + 1, -1, 1.4, 1.4, 0, 'white')
    leafOval(s * 6, -7, 8, 1.6, -s * 0.43, '#ffe7a4')
  }
  leafOval(0, 5, 2.4, 3.7, 0, '#ffa33a')
  ctx.restore()
}
function forestBand(ground, blend) {
  scoreRibbon(ground)
  const b = beatAt(musicTime),
    night = blend > 0.5
  const branch = night ? '#342347' : '#0e4042',
    leaf = night ? '#815196' : '#459775'
  ctx.save()
  ctx.lineCap = 'round'
  // Suspended vines bow under the owls, with a little delay after each landing.
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(720 + side * (424 + 25 * Math.sin(distance / 480)), 0)
    const t = b + (side === 1 ? 0.5 : 0),
      swing = Math.sin(t * Math.PI * 0.5) * 16
    const base = ground * 0.35 + 9 * Math.cos(t * 2 * Math.PI - 0.35)
    const point = (u) => [u * 185 + swing * (1 - u * u), base - (base + 48) * u * u]
    ctx.beginPath()
    for (let i = -25; i <= 25; i++) ctx.lineTo(...point(i / 25))
    ctx.lineWidth = 7
    ctx.strokeStyle = branch
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.strokeStyle = leaf
    ctx.stroke()
    for (let i = -9; i <= 9; i++) {
      if (!i) continue
      const [x, y] = point(i / 10)
      const tilt = Math.sin(t * Math.PI + i * 0.37) * 0.4
      for (const s of [-1, 1]) {
        const a = 1.6 + s * 0.83 + tilt
        leafOval(x + 13 * Math.cos(a), y + 13 * Math.sin(a), 16, 5.5, a, s === 1 ? branch : leaf)
      }
      if (i % 3 === 0) {
        glow(x, y + 9, 15 + 6 * Math.cos(t * Math.PI * 2 + i), night ? '#ff8fd9' : '#ffb53b')
        leafOval(x, y + 9, 3, 5, 0, '#ffef9f')
      }
    }
    perchOwl(...point(-0.13), t, 0.87, night)
    perchOwl(...point(0.14), t - 0.14, 0.68, night)
    ctx.restore()
  }
  // Flower clusters pass a wave across the clearing, rooted at the path.
  const pan = distance * 0.78
  for (let i = Math.floor(pan / 212); i <= Math.floor(pan / 212) + 7; i++) {
    const origin = i * 212 - pan + 46 + 36 * Math.sin(i * 31)
    for (let j = 0; j < 3; j++) {
      const x = origin + j * 21,
        t = b - x / 950 + i * 0.12
      const h = 32 + 27 * Math.sin(i * 27 + j) ** 2 + (j === 1 ? 18 : 0)
      const lean = Math.sin(Math.PI * t) * 0.46,
        accent = Math.cos(t * 2 * Math.PI)
      const dx = h * lean,
        dy = -h + accent * 5
      ctx.save()
      ctx.translate(x, ground - 1)
      ctx.globalAlpha = 0.81
      ctx.strokeStyle = branch
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(-dx * 0.15, dy * 0.56, dx, dy)
      ctx.stroke()
      for (const s of [-1, 1]) {
        leafOval(s * 10 + dx * 0.16, dy * 0.49, 14, 4, s * (-0.55 + accent * 0.3), leaf)
        leafOval(s * 10, -6, 16, 5, -s * 0.48, branch)
      }
      ctx.translate(dx, dy)
      ctx.rotate(lean * 2)
      const hue = night ? '#f193d2' : '#ffbd42'
      for (let k = 0; k < 6; k++) {
        ctx.rotate(Math.PI / 3)
        leafOval(0, -7, 3.6, 5 + accent, 0, k % 2 ? hue : '#ffefba')
      }
      leafOval(0, 0, 5, 5, 0, '#713634')
      glow(0, 0, 13 + accent * 6, hue)
      ctx.restore()
    }
  }
  ctx.restore()
}

// Tiny glints travel independently of the camera and brighten on the beat.
const fireflyHalos = new Map()
function fireflyHalo(color) {
  if (typeof OffscreenCanvas === 'undefined') return
  if (!fireflyHalos.has(color)) {
    const halo = new OffscreenCanvas(48, 48)
    paintLayer(halo.getContext('2d'), () => glow(24, 24, 24, color))
    fireflyHalos.set(color, halo)
  }
  return fireflyHalos.get(color)
}
function fireflies(groove) {
  ctx.save()
  ctx.translate(camera, 0)
  ctx.fillStyle = '#fffdba'
  const color = level >= stageIndex.mooncap ? '#ffe19f' : '#ffcf41'
  const halo = fireflyHalo(color)
  for (let i = 0; i < (compactScene ? 42 : 100); i++) {
    const x = (i * 413.6 + time * 8 + Math.sin(time + i) * 15 + 1500000 - distance * 0.58) % 1500
    const y = -H * (0.04 + ((i * 0.371) % 0.62)) + Math.sin(time * 0.9 + i) * 25
    const size = (2 + 2 * Math.sin(i + time * 2)) * (1 + 0.34 * Math.cos(2 * Math.PI * groove - x * 0.01))
    if (size < 0.65) continue
    const r = size * 3
    if (halo) ctx.drawImage(halo, x - r, y - r, r * 2, r * 2)
    else glow(x, y, r, color)
    ctx.fillStyle = '#fffdba'
    ctx.fillRect(x - size / 2, y - size / 2, size, size)
    if (size > 4 && i % 3 === 0) {
      ctx.fillRect(x - size, y - 0.5, 2 * size, 1)
      ctx.fillRect(x - 0.5, y - 1.6 * size, 1, 3.2 * size)
    }
  }
  ctx.restore()
}
