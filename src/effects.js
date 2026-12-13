// Effects use world coordinates relative to the walking surface.
const effects = []
let freeze = 0
function sigil(x, y, r, angle) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.strokeStyle = '#cfffff'
  ctx.shadowColor = '#00eaff'
  ctx.shadowBlur = compactScene ? 0 : 6
  ctx.lineWidth = 1.6
  ctx.beginPath()
  for (const radius of [r, r * 0.86]) {
    ctx.moveTo(radius, 0)
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
  }
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6)
    ctx.moveTo(0, r * 1.08)
    ctx.lineTo(0, r * 0.91)
    if (i % 2 === 0) ctx.lineTo(r * 0.73, -r * 0.43)
  }
  ctx.stroke()
  ctx.restore()
}
function flames(x, y, size) {
  ctx.save()
  ctx.translate(x, y)
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 15; i++) {
    const u = i / 14 - 0.5,
      t = time * 7 + i * 19
    const h =
      size * (0.52 + 0.22 * Math.sin(t) + 0.14 * Math.sin(t * 0.7)) * (1 - Math.abs(u) * 1.5)
    const w = size * 0.12,
      base = u * size * 0.8,
      tip = base + Math.sin(t * 0.53) * w
    ctx.fillStyle = i % 3 ? '#ff3e0066' : '#ffb50c99'
    ctx.beginPath()
    ctx.moveTo(base - w, 0)
    ctx.bezierCurveTo(base - w, -h * 0.55, tip + w, -h * 0.45, tip, -h)
    ctx.quadraticCurveTo(base + w * 1.7, -h * 0.3, base + w, 0)
    ctx.fill()
  }
  ctx.restore()
}
function impact(x, y, color, large) {
  const size = large ? 245 : 125
  freeze = large ? 0.068 : 0.025
  effects.push({ ring: true, x, y, color, size, age: 0, life: 0.54 })
  const hot = color.startsWith('#ff')
  for (let i = 0; i < (large ? 160 : 65); i++) {
    const a = Math.random() * Math.PI * 2,
      v = (0.6 + Math.random() * 4.6) * size
    const life = 0.22 + Math.random() * 0.72,
      chunk = i % 7 === 0
    effects.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 180,
      life,
      age: 0,
      color: chunk ? '#302637' : i % 4 ? color : hot ? '#ffdf55' : '#eaffff',
      chunk,
      r: chunk ? 4 + Math.random() * 11 : 1 + Math.random() * 4,
    })
  }
}
function trail(x, y, color, large) {
  for (let i = 0; i < (large ? 8 : 3); i++)
    effects.push({
      x,
      y: y + Math.random() * 32 - 16,
      vx: -80 - Math.random() * 290,
      vy: -180 + Math.random() * 290,
      life: 0.14 + Math.random() * 0.22,
      age: 0,
      r: Math.random() * 7 + 2,
      color,
    })
}
function updateEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const p = effects[i]
    p.age += dt
    if (p.age >= p.life) {
      effects.splice(i, 1)
      continue
    }
    if (p.pour || p.ring || p.bolt || p.beam || p.slash) continue
    p.x += p.vx * dt
    p.y += p.vy * dt
    const drag = Math.exp(-dt * 3)
    p.vx *= drag
    p.vy = p.vy * drag + dt * (p.chunk ? 1450 : 420)
    if (p.y > 8 && p.vy > 0) {
      p.y = 8
      p.vy *= -0.42
    }
  }
}
function renderEffects() {
  ctx.save()
  for (const p of effects) {
    // Thin cosmetic sparks only. Every hit, arc and ring remains visible.
    if (compactScene && p.vx !== undefined && p.r < 3.5) continue
    const t = p.age / p.life,
      k = 1 - t
    ctx.globalCompositeOperation = p.chunk ? 'source-over' : 'lighter'
    ctx.globalAlpha = k
    if (p.pour) {
      drawPour(p, t)
      continue
    }
    if (p.slash) {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      glow(0, 0, p.size * 0.65 * k, p.color)
      for (let j = 0; j < 7; j++) {
        ctx.rotate((Math.PI * 2) / 7)
        const r = p.size * (j === 0 ? 1.5 : j % 2 ? 0.54 : 0.86) * (1 - k ** 3 * 0.65)
        ctx.beginPath()
        ctx.moveTo(r * t * 0.7, -8 * k)
        ctx.lineTo(r, 0)
        ctx.lineTo(r * t * 0.7, 8 * k)
        ctx.fillStyle = j % 2 ? p.color : '#fff7db'
        ctx.fill()
      }
      ctx.restore()
    } else if (p.beam) {
      ctx.save()
      ctx.strokeStyle = '#cfffff'
      ctx.shadowColor = '#12daff'
      ctx.shadowBlur = 18
      ctx.lineWidth = 7 * k
      ctx.beginPath()
      ctx.moveTo(p.tipX, p.tipY)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      ctx.restore()
    } else if (p.bolt) {
      ctx.save()
      ctx.strokeStyle = '#cfffff'
      ctx.shadowBlur = 22
      ctx.shadowColor = '#099fff'
      ctx.lineWidth = 7 * k
      ctx.beginPath()
      ctx.moveTo(p.x, -70)
      for (let y = -105; y > -H; y -= 30) ctx.lineTo(p.x + Math.random() * 65 - 32, y)
      ctx.stroke()
      ctx.restore()
    } else if (p.ring) {
      const r = p.size * (1 - k ** 4)
      ctx.globalCompositeOperation = 'source-over'
      glow(p.x, p.y, p.size * k, p.color)
      ctx.globalCompositeOperation = 'lighter'
      ctx.strokeStyle = p.color
      ctx.lineWidth = 1 + 9 * k ** 4
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.scale(1, 0.085)
      glow(0, 0, p.size * 1.4 * k, '#ffe9b7')
      ctx.restore()
    } else if (p.chunk) {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(t * 12)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.7)
      ctx.restore()
    } else {
      ctx.strokeStyle = p.color
      ctx.lineWidth = p.r * k
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.044, p.y - p.vy * 0.044)
      ctx.stroke()
      if (!compactScene) glow(p.x, p.y, p.r * 3, p.color)
    }
  }
  ctx.restore()
}

// The same enamel seal identifies both the oak cask and the factory drum.
function oilMark(scale) {
  ctx.save()
  ctx.scale(scale, scale)
  ctx.rotate(Math.PI / 4)
  ctx.fillStyle = '#241426'
  ctx.fillRect(-16, -16, 32, 32)
  ctx.fillStyle = '#ffae20'
  ctx.fillRect(-14, -14, 28, 28)
  ctx.fillStyle = '#ffe368'
  ctx.fillRect(-12, -12, 24, 24)
  ctx.rotate(-Math.PI / 4)
  ctx.fillStyle = '#160f20'
  ctx.beginPath()
  ctx.moveTo(0, -14)
  ctx.bezierCurveTo(-3, -8, -18, 9, 0, 12)
  ctx.bezierCurveTo(18, 9, 3, -8, 0, -14)
  ctx.fill()
  leafOval(-4, 3, 1.3, 3, 0.3, '#fff5b4')
  ctx.restore()
}

function drawPour(p, t) {
  ctx.save()
  ctx.globalCompositeOperation = 'source-over'
  const dir = p.targets[0].x >= p.x ? 1 : -1
  const tip = Math.min(1, t * 3.5)
  const angle = dir * tip * 1.94
  const y = p.y - 95 * Math.sin(tip * 1.57)
  const x = p.x + dir * tip * 28
  ctx.globalAlpha = Math.min(1, (1 - t) * 4)
  const lipX = x + Math.sin(angle) * p.w * 0.43,
    lipY = y - Math.cos(angle) * p.w * 0.43
  if (t > 0.16) {
    for (const f of p.targets) {
      const endX = f.x,
        endY = f.y - 62
      const start = Math.max(0, (t - 0.6) / 0.36),
        end = Math.min(1, (t - 0.16) / 0.29)
      if (start >= end) continue
      ctx.lineCap = 'round'
      ctx.beginPath()
      for (let i = 0; i <= 20; i++) {
        const u = start + ((end - start) * i) / 20
        ctx.lineTo(lipX + (endX - lipX) * u, lipY + (endY - lipY) * u - 340 * u * (1 - u))
      }
      for (const [w, color] of [
        [15, '#ed9f3c'],
        [12, '#150e24'],
        [3, '#674372'],
      ]) {
        ctx.lineWidth = w
        ctx.strokeStyle = color
        ctx.stroke()
      }
      if (end === 1) {
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4,
            r = (((t - 0.45) * 2 + i * 0.13) % 1) * 70
          leafOval(
            endX + r * Math.cos(a),
            endY + r * Math.sin(a) + r * r * 0.009,
            4,
            7,
            a,
            '#26112f'
          )
        }
      }
    }
  }
  sprite(p.noun, x, y + p.w * 0.5, p.w, angle)
  ctx.restore()
}

function drawFuse(x, y, w, t) {
  ctx.save()
  const pulse = 0.5 + 0.5 * Math.cos(t * 12 * Math.PI)
  const r = w * 0.58
  const spread = ctx.createLinearGradient(x - blastRadius, 0, x + blastRadius, 0)
  spread.addColorStop(0, '#ff591a55')
  spread.addColorStop(0.5, '#ffdb68cc')
  spread.addColorStop(1, '#ff591a55')
  ctx.fillStyle = spread
  ctx.fillRect(x - blastRadius, y - 9, blastRadius * 2, 3 + 3 * pulse)
  ctx.translate(x, y - w * 0.55)
  ctx.lineWidth = 7
  ctx.strokeStyle = '#391321'
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 4
  ctx.strokeStyle = t > 0.65 ? '#ff461a' : '#ffe66e'
  const a = -Math.PI * 0.5 + Math.PI * 2 * t
  ctx.beginPath()
  ctx.arc(0, 0, r, a, 1.5 * Math.PI)
  ctx.stroke()
  glow(Math.cos(a) * r, Math.sin(a) * r, 16 + 18 * pulse, '#ffcc39')
  ctx.restore()
}
