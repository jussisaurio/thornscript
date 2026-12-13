function crossing() {
  return phase === 'walking' && stages[level + 1]?.entrance
}

function drawRealm(id, g) {
  if (id >= 4) return drawFactory(id, g)
  const pulse = 0.5 + 0.5 * Math.cos(beatAt(musicTime) * Math.PI * 2)
  const tint = ['#36ecff', '#ffbf67', '#dc8aff', '#ff582b'][id]
  if (id === 3) {
    const img = images.eclipse
    if (!img.naturalWidth) return
    ctx.drawImage(img, 0, 0, 1672, 666, -6, -5, 1452, g + 6)
    ctx.drawImage(img, 0, 666, 1672, 275, -6, g, 1452, H - g + 5)
    const boss = foes.find((f) => f.boss)
    const act = boss?.act || 1
    if (boss?.eclipse > 0) {
      const cover = 1 - boss.eclipse / (act === 2 ? 11 : 6)
      ctx.fillStyle = 'rgba(25,2,38,' + (0.24 + 0.46 * cover) + ')'
      ctx.fillRect(-6, -6, 1452, H + 12)
      ctx.save()
      ctx.translate(720, g * 0.2)
      ctx.shadowColor = '#ff3212'
      ctx.shadowBlur = 28
      ctx.fillStyle = '#100413'
      ctx.strokeStyle = '#ffcd68'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.ellipse(0, 0, 111 + cover * 50, g * (0.19 + cover * 0.085), 0, 0, 2 * Math.PI)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 0.07 * act + 0.09 * pulse
    glow(720, g * 0.2, 145 + act * 50, tint)
    for (let i = 0; i < act * 50; i++) {
      const y = (i * 313 + time * (63 + (i % 49))) % g
      ctx.fillStyle = gold
      ctx.fillRect(((i * 637) % 1440) + 22 * Math.sin(i + y / 70), g - y, 3, 7)
    }
    ctx.restore()
  } else {
    const img = images.realms
    if (!img.naturalWidth) return
    ctx.drawImage(img, 0, [2, 343, 684][id], 1536, 335, -44 - camera * 0.16, -6, 1528, g + 8)
    // Keep the walkable lip at the same height as the foreground sprites.
    const grad = ctx.createLinearGradient(0, g, 0, H)
    grad.addColorStop(0, ['#227286', '#ca7660', '#602579'][id])
    grad.addColorStop(0.24, '#21152e')
    grad.addColorStop(1, '#08071a')
    ctx.fillStyle = grad
    ctx.fillRect(-10, g, 1460, H - g + 4)
    for (let i = -1; i < 15; i++) {
      const x = i * 112 - camera * 0.62
      ctx.fillStyle = '#10092699'
      ctx.fillRect(x, g + 2, 4, 43)
      ctx.fillStyle = tint
      ctx.fillRect(x, g, 110, 4)
      ctx.save()
      ctx.translate(x + 56, g + 52)
      ctx.rotate(Math.PI / 4)
      ctx.strokeStyle = tint
      ctx.lineWidth = 2
      ctx.strokeRect(-10, -10, 20, 20)
      ctx.globalAlpha = 0.14 + 0.25 * pulse
      glow(0, 0, 49, tint)
      ctx.restore()
    }
    ctx.fillStyle = tint
    ctx.fillRect(-10, g + 51, 1460, 1)
  }
}

function drawCrossing(kind, g) {
  const u = transition,
    t = u * u * (3 - 2 * u),
    arc = Math.sin(Math.PI * t)
  if (kind === 'shutter') return drawShutter(g, t)
  const id = stages[level + 1].realm
  const lift = kind === 'lift',
    fall = kind === 'fall',
    dark = kind === 'eclipse'
  ctx.save()
  ctx.fillStyle = '#100a22'
  ctx.fillRect(0, 0, 1440, H)
  let x = 178 + arc * 400,
    y = g - arc * 92,
    size = 172
  if (lift || fall) {
    const scroll = H * (lift ? 1 : -1)
    ctx.save()
    ctx.translate(0, t * scroll)
    if (fall) {
      ctx.beginPath()
      ctx.rect(0, 0, 1440, g)
      ctx.clip()
    }
    paintForest(g)
    ctx.restore()
    ctx.save()
    ctx.translate(0, (t - 1) * scroll)
    drawRealm(id, g)
    ctx.restore()
    if (fall) {
      for (let j = 0; j < 20; j++) {
        const d = Math.max(0, u - ((j * 7) % 11) * 0.016)
        ctx.save()
        ctx.translate(j * 74, g - H * t + d * d * H * 5)
        ctx.rotate(Math.sin(j * 3) * d * 3)
        ctx.fillStyle = '#38223a'
        ctx.fillRect(-3, 0, 78, H - g)
        ctx.fillStyle = '#996646'
        ctx.fillRect(-3, 0, 78, 11)
        ctx.restore()
      }
      y += arc * 142 * Math.sin(u * 7)
    } else {
      sigil(x, y + 20, 85, time * 2)
      glow(x, y + 26, 115, cyan)
      for (let i = -4; i <= 4; i++)
        leafOval(x + i * 18, y + 28, 12, 56 - Math.abs(i) * 8, i * 0.12, i % 2 ? '#2396cf' : cyan)
    }
    ctx.globalAlpha = arc
    for (let j = 0; j < 74; j++) {
      ctx.fillStyle = lift ? cyan : '#c38e71'
      ctx.fillRect(
        (j * 233) % 1440,
        (H * (j * 0.38 + 4 + t * (lift ? 3 : -3))) % H,
        2 + (j % 7),
        lift ? 95 : 13
      )
    }
    ctx.globalAlpha = 1
  } else {
    paintForest(g)
    const r = t * Math.hypot(820, H * 0.55)
    ctx.save()
    ctx.beginPath()
    ctx.arc(720, H * 0.48, r, 0, Math.PI * 2)
    ctx.clip()
    drawRealm(id, g)
    ctx.fillStyle = dark ? '#0c020e' : '#341853'
    ctx.globalAlpha = Math.min(1, 2 * (1 - t))
    ctx.fillRect(0, 0, 1440, H)
    ctx.restore()
    ctx.save()
    ctx.globalAlpha = arc
    glow(720, H * 0.48, 320, dark ? '#ff5112' : '#cd75ff')
    if (!dark) sigil(720, H * 0.48, r, -time * 2)
    ctx.strokeStyle = dark ? '#ffac47' : '#fff1fb'
    ctx.lineWidth = 9
    ctx.shadowColor = ctx.strokeStyle
    ctx.shadowBlur = 28
    ctx.beginPath()
    ctx.arc(720, H * 0.48, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
    if (!dark) {
      size *= 1 - 0.98 * arc
      x += 142 * arc
      y -= arc * H * 0.12
    }
  }
  const held = graph.select('held')[0]
  if (held) {
    ctx.save()
    ctx.translate(x - 85, y)
    ctx.scale(size / 172, size / 172)
    item({ ...held, x: 0 }, 0)
    ctx.restore()
  }
  pose('mage', arc > 0.2 ? 7 : 0, x, y, size, fall ? arc * 0.42 : -arc * 0.17)
  ctx.restore()
}

function drawEclipse(f, g) {
  ctx.save()
  if (f.eclipse > 0) {
    const fraction = f.eclipse / (f.act === 2 ? 11 : 6)
    ctx.save()
    ctx.translate(178, -85)
    ctx.globalAlpha = 0.28
    glow(0, 0, 235, '#ff1400')
    ctx.globalAlpha = 0.9
    ctx.strokeStyle = '#ff5524'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(0, 0, 110, -Math.PI / 2, Math.PI * (2 * fraction - 0.5))
    ctx.stroke()
    ctx.restore()
  }
  ctx.translate(camera + 720, -g * 0.78)
  ctx.shadowColor = '#160515'
  ctx.shadowBlur = 5
  ctx.fillStyle = '#19091b'
  ctx.fillRect(-270, 1, 540, 14)
  ctx.strokeStyle = gold
  ctx.lineWidth = 2
  ctx.strokeRect(-270, 1, 540, 14)
  ctx.fillStyle = f.guard ? cyan : '#ff4256'
  ctx.fillRect(-268, 3, (536 * f.hp) / f.max, 10)
  for (const x of [-270, -90, 90, 270]) {
    ctx.save()
    ctx.translate(x, 8)
    ctx.rotate(0.785)
    ctx.fillStyle = gold
    ctx.fillRect(-5, -5, 10, 10)
    ctx.restore()
  }
  ctx.fillStyle = gold
  ctx.font = 'bold 22px Georgia'
  ctx.textAlign = 'center'
  const title = ['I   ·   Awakening', 'II   ·   Black Sun', 'III   ·   Requiem'][f.act - 1]
  const heading =
    'THORN ELDER    ✦    ' + (f.eclipse > 0 ? 'ECLIPSE   ' + Math.ceil(f.eclipse / enemySpeed) : title)
  ctx.strokeStyle = '#220815'
  ctx.lineWidth = 5
  ctx.strokeText(heading, 0, -9)
  ctx.fillText(heading, 0, -9)
  ctx.restore()
}

const machineSize = { bot: 164, drone: 142, king: 240 }
// Four poses per species and two status tints. Filter at sprite resolution
// once, never against the entire Retina framebuffer during combat.
const machineTints = new Map()
function drawMachine(role, x, y, w, stride, tint = null) {
  const img = images.robots
  if (!img.naturalWidth) return
  const [top, bottom] = role === 'bot' ? [0, 334] : role === 'drone' ? [365, 658] : [671, 1060]
  const frame = Math.floor(role === 'drone' ? beatAt(musicTime) * 2 + 40 : stride * 0.53) % 4
  const h = ((bottom - top) * w) / 362
  if (tint && typeof OffscreenCanvas !== 'undefined') {
    const key = role + '/' + frame + '/' + tint
    let image = machineTints.get(key)
    if (!image) {
      image = new OffscreenCanvas(362, bottom - top)
      const pen = image.getContext('2d')
      pen.filter = tint
      pen.drawImage(img, 362 * frame, top, 362, bottom - top, 0, 0, 362, bottom - top)
      machineTints.set(key, image)
    }
    ctx.drawImage(image, x - w / 2, y - h, w, h)
    return
  }
  if (tint) {
    ctx.save()
    ctx.filter = tint
  }
  ctx.drawImage(img, 362 * frame, top, 362, bottom - top, x - w / 2, y - h, w, h)
  if (tint) ctx.restore()
}

function drawShutter(g, t) {
  const cover = Math.min(1, 4 * Math.min(t, 1 - t))
  if (t < 0.5) paintForest(g)
  else drawRealm(stages[level + 1].realm, g)
  pose('mage', 0, 178, g, 172)
  ctx.save()
  const h = H * 0.5 * cover
  for (const s of [-1, 1]) {
    ctx.save()
    ctx.translate(0, s === 1 ? 0 : H)
    ctx.scale(1, s)
    ctx.fillStyle = '#101628'
    ctx.fillRect(0, 0, 1440, h)
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = '#242e43'
      ctx.fillRect(0, h - 51 - i * 50, 1440, 43)
      ctx.fillStyle = '#ffb327'
      ctx.fillRect(i * 96, h - 19, 58, 14)
    }
    ctx.restore()
  }
  if (cover === 1) {
    ctx.textAlign = 'center'
    ctx.font = 'bold 44px Georgia'
    ctx.fillStyle = '#0a0d19'
    ctx.fillRect(319, H * 0.5 - 54, 802, 108)
    ctx.fillStyle = gold
    ctx.fillText('WORLD II   ✦   THE IRONWORKS', 720, H * 0.5 + 15)
  }
  ctx.restore()
}
