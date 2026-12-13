// Each clearing owns local world coordinates. Only the renderer applies camera travel.
const spacing = 1450
const props = new Set([
  'scrap',
  'drum',
  'burner',
  'battery',
  'berry',
  'bell',
  'flute',
  'stone',
  'barrel',
  'wood',
  'ash',
  'fire',
  'seeds',
  'crystal',
])
const frames = {
  mage: [313, 313, 296, 313, 318, 316, 289, 316, 316, 314, 308, 304],
  imp: [295, 297, 290, 269, 266, 281, 292, 292, 290, 288, 290, 296],
  elder: [297, 298, 298, 295, 295, 294, 292, 295, 296, 297, 296, 298],
}
// Gem centers in the painted conductor atlas, in sheet pixels.
const staff = [
  [302, 164],
  [661, 155],
  [1019, 150],
  [1382, 162],
  [300, 520],
  [661, 516],
  [1020, 514],
  [1386, 531],
  [300, 889],
  [630, 783],
  [1048, 891],
  [1358, 809],
]
function gemPosition(index, x, y, lean = 0) {
  const [u, v] = staff[index],
    scale = 172 / 300
  const dx = ((u % 362) - 181) * scale,
    dy = ((v % 362) - frames.mage[index]) * scale
  return [
    x + dx * Math.cos(lean) - dy * Math.sin(lean),
    y + dy * Math.cos(lean) + dx * Math.sin(lean),
  ]
}
const stride = [0, 4, 1, 2, 3, 7, 5, 6]
let camera = 0,
  zoom = 1,
  depart = 0,
  dead = [],
  heroKick = 0,
  hop = null
function pose(name, index, x, y, w, rotation = 0) {
  const atlas = images[name + '-sheet']
  if (!atlas.naturalWidth) return
  const col = index % 4,
    row = Math.floor(index / 4),
    scale = w / 300
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.scale(scale, scale)
  ctx.drawImage(atlas, col * 362, row * 362, 362, 362, -181, -frames[name][index], 362, 362)
  ctx.restore()
}
// Camera offsets may be negative when the last enemy dies at close range.
// Player travel starts at zero regardless of the previous camera position.
function walkDistance() {
  const u = transition
  return spacing * (u - Math.sin(u * 2 * Math.PI) * 0.11) + Math.sin(u * Math.PI) * 70
}
function moveCamera(dt) {
  if (phase === 'curtain') {
    const d = progress.finale
    if (d && !d.reduced) {
      const blend = 1 - Math.exp(-dt * 5)
      camera += (d.x - 720 - camera) * blend
      zoom += (1.17 - zoom) * blend
    }
    return
  }
  if (crossing()) {
    const step = Math.floor(transition * 6)
    transition = Math.min(1, transition + dt / 3)
    if (Math.floor(transition * 6) > step)
      note(110 * 2 ** ((crossing() === 'lift' ? step : 5 - step) / 3), 0.38, 0.05, 110)
    return
  }
  const old = distance
  if (phase === 'ready' || phase === 'intro') {
    // Four beats from the title pose to the first clearing.
    transition = phase === 'ready' ? 0 : Math.min(1, Math.max(0, beatAt(musicTime) / 4))
    const remaining = 1 - transition * transition * (3 - 2 * transition)
    camera = -1102 * remaining
    zoom = 1 + 0.22 * remaining
  } else if (phase === 'walking') {
    transition = Math.min(1, transition + dt / 2.75)
    // Ease at both ends, keeping the stride tied to actual ground travel.
    const u = transition
    camera = depart + (spacing - depart) * (u - Math.sin(u * 2 * Math.PI) * 0.11)
    zoom += (1 - zoom) * Math.min(1, dt * 6)
  } else {
    const front = foes[0]
    const focus = front ? Math.min(1, Math.max(0, 1 - (front.x - 300) / 970)) : 0
    const target = phase === 'ready' ? 0 : 36 - 85 * focus + castFlash * 58
    camera += (target - camera) * (1 - Math.exp(-dt * 5))
    zoom += (1 + focus * 0.062 + castFlash * 0.048 - zoom) * (1 - Math.exp(-dt * 5))
  }
  distance = level * spacing + camera
  if (phase === 'walking' && !hop) {
    // One ballistic jump over adjacent props instead of bouncing between them.
    const x = 178 + walkDistance()
    const obstacles = [...graph.nodes.values()]
      .filter((o) => props.has(o.noun) && o.noun !== 'ash' && o.x > x)
      .sort((a, b) => a.x - b.x)
    const first = obstacles[0]
    if (first && first.x - x < 157) {
      let end = first.x
      for (const o of obstacles) {
        if (o.x - end > 285) break
        end = o.x
      }
      hop = { from: x, to: end + 146 }
      burst(x, -6, 16, '#d7c582', 107)
      note(210, 0.23, 0.04, 460)
    }
  }
  if (phase === 'walking' && hop && 178 + walkDistance() >= hop.to) {
    burst(hop.to, -4, 22, '#d7c582', 128)
    note(135, 0.11, 0.08, 48)
    hop = null
  }
  if (phase === 'walking' && !hop && Math.floor(old / 151) !== Math.floor(distance / 151)) {
    burst(camera + 155, -5, 9, '#d7c582', 85)
    note(116, 0.075, 0.035, 50)
  }
  heroKick *= Math.exp(-dt * 9)
  for (const body of dead) {
    body.age += dt
    body.x += body.vx * dt
    body.y += body.vy * dt
    body.vy += 2030 * dt
    if (body.y > 0) {
      body.y = 0
      body.vy *= -0.36
      body.vx *= 0.66
      burst(body.x, -5, 8, '#b282ad', 100)
    }
  }
  dead = dead.filter((d) => d.age < 0.61)
  for (const o of graph.nodes.values()) {
    if (!props.has(o.noun) || o.held) continue
    const lifting =
      phase !== 'walking' && selected.has(o) && o.noun !== 'fire' && o.noun !== 'burner'
    const target = lifting ? 33 + 5 * Math.sin(time * 6) : 0
    if (o.falling && !lifting) {
      o.fallSpeed = (o.fallSpeed || 0) + dt * 2300
      o.lift -= o.fallSpeed * dt
      if (o.lift <= 0) {
        o.lift = 0
        o.falling = false
        burst(o.x, -7, 14, '#dbc390', 100)
        note(132, 0.13, 0.06, 47)
      }
    } else {
      o.falling = false
      o.lift = (o.lift || 0) + (target - (o.lift || 0)) * (1 - Math.exp(-dt * 12))
    }
    if (o.vx) {
      o.x += o.vx * dt
      o.angle = (o.angle || 0) + (o.vx * dt) / 44
      o.vx *= Math.exp(-dt * 5)
      if (o.x < 275) {
        o.x = 275
        o.vx = Math.abs(o.vx) * 0.28
      }
      if (Math.abs(o.vx) < 2) o.vx = 0
    }
  }
}
function drawMage() {
  const moving = phase === 'walking'
  const travel = moving ? walkDistance() : 0
  let x = 178 + travel - heroKick,
    lean = 0
  let y = 0,
    index = 8
  if (phase === 'intro' || phase === 'ready') {
    const u = transition
    x -= 560 * (1 - u * u * (3 - 2 * u))
  }
  if (phase === 'intro') {
    const jump = Math.max(0, (transition - 0.66) / 0.34)
    y = -4 * jump * (1 - jump) * Math.min(96, H * 0.14)
    index = jump > 0 ? (jump < 0.5 ? 2 : 6) : stride[Math.floor((x + 382) / 38) % 8]
  } else if (moving) {
    index = stride[Math.floor(travel / 38) % 8]
    if (hop) {
      const u = Math.max(0, Math.min(1, (x - hop.from) / (hop.to - hop.from)))
      y = -4 * Math.min(202, H * 0.34) * u * (1 - u)
      index = u < 0.17 ? 5 : u < 0.45 ? 2 : u < 0.78 ? 6 : 3
    }
  } else if (hurt > 0.18) index = 11
  else if (castFlash > 0.05) index = 10
  else if (input.value) index = 9
  else {
    const b = beatAt(musicTime),
      step = Math.floor(b),
      u = b - step
    const sway = Math.cos(Math.PI * b),
      bounce = 4 * u * (1 - u)
    x += sway * 10
    lean = -0.088 * sway + 0.032 * Math.sin(2 * Math.PI * b)
    y = -bounce * (step % 2 === 0 ? 9 : 14)
    // Alternating lifted feet, with a staff flourish at the end of the bar.
    index = u < 0.16 || u > 0.85 ? 8 : step % 4 === 3 ? 9 : step % 2 === 0 ? 1 : 5
  }
  const [tipX, tipY] = gemPosition(index, x, y, lean)
  shadow(x, 160 + y * 0.4)
  if (input.value && !moving)
    sigil(tipX, tipY, 24 + Math.min(52, input.value.length * 4), time * 0.7)
  pose('mage', index, x, y, 172, lean)
  if (images['mage-sheet'].naturalWidth) melodyTrail(tipX, tipY)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(tipX, tipY, 6 + Math.min(16, input.value.length * 2) + castFlash * 92, cyan)
  ctx.restore()
}
function shove(f, amount) {
  f.recoil = (f.recoil || 0) + amount
  f.flash = 0.22
}
function fall(f, launch = false) {
  if (stages[level].salvage && machineSize[f.role]) {
    graph.add('scrap', Math.min(1100, Math.max(350, f.x)), {
      wreck: true,
      falling: true,
      lift: 140,
    })
    burst(f.x, -80, 24, cyan)
  }
  if (f.boss) {
    progress.finale = {
      x: f.x,
      y: f.y || 0,
      beat: 0,
      last: musicTime,
      step: 0,
      reduced: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    }
    return
  }
  dead.push({
    role: f.role,
    boss: f.boss,
    x: f.x,
    y: f.y || 0,
    vx: (launch ? 550 : 260) + (f.recoil || 0) * 1.8,
    vy: launch ? -610 : -490,
    age: 0,
  })
}
function moveFoe(f, dt) {
  if (f.recoil > 1) {
    const shift = f.recoil * (1 - Math.exp(-dt * 7))
    f.x += shift
    if (f.role === 'king') f.x = Math.min(1270, f.x)
    f.recoil -= shift
  }
  if (['drone', 'moth', 'ghost', 'griffin'].includes(f.role)) return
  if (f.vy || f.y < 0) {
    f.vy += 2150 * dt
    f.y += f.vy * dt
    if (f.y >= 0) {
      f.vy = f.y = 0
      burst(f.x, -6, 12, '#b7b488', 115)
      if (f.boss) shake = 5
    }
  }
  if (
    f.sniffing ||
    f.frozen ||
    f.reversed ||
    f.recoil > 20 ||
    f.windup > 0 ||
    f.cast > 0 ||
    (f.brace && f.plant > 0)
  )
    return
  const speed = enemySpeed * (f.dash ? dashSpeed : f.speed)
  for (const o of graph.nodes.values()) {
    if (!props.has(o.noun) || o.noun === 'ash' || f.y < 0 || o.lift > 12) continue
    const lead = f.x - o.x
    if (lead <= 0 || lead > speed * 0.35 + 25) continue
    if (level === 0 && !f.tripped && o.noun === 'barrel') {
      f.tripped = true
      f.stumble = 1.35
      f.vy = -360
      f.y = -1
      burst(f.x, -12, 18, gold, 160)
      break
    }
    if (!f.boss && !f.dash) {
      f.vy = -760
      f.y = -1
      break
    }
    if (lead > 100) continue
    if (
      (o.noun === 'barrel' || o.noun === 'drum' || o.noun === 'wood') &&
      o.x > 300 &&
      !(o.vx < 0)
    ) {
      o.vx = -585
      burst(o.x, -20, 16, '#cf9042', 130)
    } else if (o.noun === 'stone' || o.noun === 'scrap') {
      f.vy = -685
      f.y = -1
    }
  }
}
function drawOak(x, y, w, step) {
  if (!images.oak.naturalWidth) return
  const frame = [0, 1, 3, 2][Math.floor(step * 0.65) % 4]
  const top = frame < 2 ? 0 : 614
  const height = frame < 2 ? 565 : 609
  const h = (w * height) / 627
  ctx.drawImage(images.oak, (frame % 2) * 627, top, 627, height, x - w / 2, y - h, w, h)
}
function drawFoe(f, w) {
  const x = f.x,
    y = f.y || 0
  const key = f.boss ? 'elder' : 'imp'
  let frame = phase === 'ready' ? 8 : Math.floor(f.stride || 0) % 8
  if (phase === 'ready') {
    const idle = (time + f.x * 0.007) % 4.4
    if (idle > 3.64) frame = idle > 4.18 ? 10 : 9
  }
  if (f.flash > 0 || f.recoil > 35) frame = 11
  else if (f.dash || f.reversed || f.cast > 0) frame = 10
  else if (f.windup > 0 || (f.brace && f.plant > 0) || f.frozen) frame = 9
  else if (y < -10 && !f.boss) frame = f.vy < 0 ? 2 : 4
  shadow(x, w + Math.max(-45, y * 0.3))
  ctx.save()
  if (progress.plant?.press) underPress(f, w, progress.plant.press)
  if (f.stumble > 0) {
    const t = 1 - f.stumble / 1.35
    ctx.translate(x, y)
    ctx.rotate(-1.32 * Math.sin(Math.PI * t))
    ctx.translate(-x, -y)
  }
  if (f.flurry) {
    const cy = y - w * 0.47
    ctx.translate(x, cy)
    ctx.rotate(f.flurry.tilt || 0)
    ctx.translate(-x, -cy)
  }
  if (f.sniffing && !f.flurry && !f.frozen && !f.reversed) {
    const sniff = Math.max(0, Math.sin(beatAt(musicTime) * Math.PI)) * Math.sin(time * 16)
    ctx.translate(x, y)
    ctx.rotate(0.065 * sniff)
    ctx.translate(-x, -y)
  }
  if (f.reversed) {
    ctx.translate(x * 2, 0)
    ctx.scale(-1, 1)
  }
  if (f.role === 'hex') ctx.filter = 'hue-rotate(70deg)'
  if (f.flash > 0.13) ctx.filter = 'brightness(210%)'
  else if (f.slow > 0) ctx.filter = 'grayscale(70%)'
  if (f.role === 'oak') drawOak(x, y, w, f.stride)
  else if (machineSize[f.role]) {
    drawMachine(f.role, x, y, w, f.stride)
    if (f.role === 'king') drawKingWorks(f)
  } else if (visitors[f.role]) drawVisitor(f.role, x, y, w, f.stride)
  else if (species[f.role]) drawSpecies(f, x, y, w)
  else pose(key, frame, x, y, w)
  ctx.restore()
  if (f.brace) {
    ctx.save()
    ctx.translate(x - w * 0.5, y - w * 0.39)
    ctx.lineWidth = 5
    ctx.strokeStyle = '#ffbd48'
    ctx.shadowColor = '#ff6729'
    ctx.shadowBlur = 8
    for (const dx of [0, 14]) {
      ctx.beginPath()
      ctx.moveTo(dx + 14, -26)
      ctx.lineTo(dx, 0)
      ctx.lineTo(dx + 14, 26)
      ctx.stroke()
    }
    ctx.restore()
  }
}
function drawRemains() {
  for (const d of dead) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, (0.61 - d.age) * 3.2)
    if (d.role === 'oak') drawOak(d.x, d.y, 211, d.age * 11)
    else if (machineSize[d.role]) drawMachine(d.role, d.x, d.y, machineSize[d.role], d.age * 11)
    else if (visitors[d.role]) drawVisitor(d.role, d.x, d.y, 166, d.age * 11)
    else if (species[d.role]) drawSpecies({ ...d, flash: 1 }, d.x, d.y, 135)
    else pose(d.boss ? 'elder' : 'imp', 11, d.x, d.y, d.boss ? 298 : 132, d.age * 2.7)
    ctx.restore()
  }
}

// Atlas crops use the ground contact (or wing hinge) as the common pivot.
const creatureFrames = {
  moth: [
    [12, 0, 350, 326],
    [376, 75, 410, 238],
    [786, 90, 350, 249],
    [1158, 0, 365, 324],
  ],
  cap: [
    [45, 348, 295, 316],
    [420, 379, 322, 270],
    [785, 341, 331, 255],
    [1170, 345, 350, 307],
  ],
  snail: [
    [4, 718, 400, 252],
    [435, 718, 329, 252],
    [771, 719, 385, 251],
    [1220, 717, 311, 254],
  ],
}
function drawSpecies(f, x, y, w) {
  if (!images.bestiary.naturalWidth) return
  const wing = f.role === 'moth'
  const cycle = [0, 1, 2, 1]
  const index =
    f.flash > 0 || f.cast > 0
      ? 3
      : f.frozen || (f.spent && wing)
        ? 1
        : cycle[Math.floor(wing ? time * 13 : (f.stride || 0) * 0.75) % 4]
  const [sx, sy, sw, sh] = creatureFrames[f.role][index]
  const scale = w / (wing ? 350 : f.role === 'cap' ? 320 : 395)
  ctx.save()
  if (f.spent) ctx.filter = 'saturate(30%) brightness(82%)'
  if (wing && !f.spent) glow(x, y - 48, 92, '#ff8626')
  const top = wing ? y - 50 - (index === 0 || index === 3 ? 192 : 111) * scale : y - sh * scale
  ctx.drawImage(images.bestiary, sx, sy, sw, sh, x - (sw * scale) / 2, top, sw * scale, sh * scale)
  ctx.restore()
  if (f.role === 'cap' && !f.spent) {
    for (let i = 0; i < 9; i++) {
      const n = (time * 0.52 + i * 0.31) % 1
      glow(x + Math.sin(i * 42 + n) * 64, y - 64 - n * 98, 8 * (1 - n), '#baff65')
    }
  }
}
function drawLoot(o, x, y, w) {
  if (o.noun === 'seeds') {
    for (let i = 0; i < 22; i++) {
      const u = i * 2.4 + time * 0.6,
        v = ((i * 17) % 19) / 19
      const a = x + Math.sin(u) * w * 0.45,
        b = y - 8 - v * w + 5 * Math.sin(u)
      glow(a, b, 13, '#95ff55')
      ctx.fillStyle = '#edffaf'
      ctx.beginPath()
      ctx.arc(a, b, 3, 0, Math.PI * 2)
      ctx.fill()
    }
    return
  }
  ctx.save()
  ctx.translate(x, y - w * 0.56 + Math.sin(time * 4) * 4)
  glow(0, 0, w, o.charged ? '#ffcd59' : '#36ffff')
  if (o.charged) sigil(0, 0, w * 0.59, time)
  ctx.scale(w, w)
  const vertices = [
    [0, -0.55],
    [0.29, -0.13],
    [0, 0.49],
    [-0.29, -0.13],
  ]
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#ffffff', '#089ebf', '#07458b', '#a1fff5'][i]
    ctx.beginPath()
    ctx.moveTo(-0.07, -0.04)
    ctx.lineTo(...vertices[i])
    ctx.lineTo(...vertices[(i + 1) % 4])
    ctx.fill()
  }
  ctx.restore()
}
function drawRoots(x, w) {
  ctx.save()
  ctx.translate(x, 0)
  ctx.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    const u = i / 5 - 0.5
    ctx.beginPath()
    ctx.moveTo(u * w, 0)
    ctx.bezierCurveTo(u * w + 36, -49, u * w - 40, -62, u * w + 6, -w * 0.58)
    ctx.lineWidth = 7
    ctx.strokeStyle = '#23401a'
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#b8eb50'
    ctx.stroke()
  }
  ctx.restore()
}

// A chorus of tiny forest spirits behind the walkable path.
function drawChorus() {
  const b = beatAt(musicTime),
    scroll = distance * 0.64
  for (let i = Math.floor(scroll / 490); i < Math.floor(scroll / 490) + 4; i++) {
    const x = i * 490 + 304 - scroll + camera + 65 * Math.sin(i * 81)
    for (let j = 0; j < 3; j++) {
      const n = i * 3 + j,
        t = b - 0.055 * j + 0.03 * Math.sin(n)
      const sway = Math.sin(Math.PI * t),
        hop = Math.max(0, Math.sin(2 * Math.PI * t - 0.55))
      const size = [0.71, 1, 0.6][j] * (0.95 + 0.12 * Math.sin(n * 17))
      const hue = level >= stageIndex.mooncap ? '#ac80ec' : '#ef9e48'
      ctx.save()
      ctx.translate(x + j * 37, -3 - Math.abs(j - 1) * 3)
      ctx.scale(size, size)
      ctx.globalAlpha = 0.83
      const oval = (x, y, w, h, c) => {
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      oval(0, 0, 22, 4, '#10252588')
      ctx.translate(0, -hop * 9)
      ctx.rotate(0.26 * sway)
      for (const side of [-1, 1]) {
        oval(side * 6, -3 - Math.max(0, side * sway) * 5, 5, 3, '#263336')
        ctx.strokeStyle = '#263336'
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(6 * side, -11)
        ctx.lineTo(15 * side, -14 - 7 * side * sway)
        ctx.stroke()
        oval(16 * side, -14 - 7 * side * sway, 3, 3, '#ffe7a5')
      }
      oval(0, -14, 10, 13, '#192b30')
      glow(0, -19, 29, hue)
      for (const side of [-1, 1]) oval(side * 4, -15, 1.8, 3, '#fff8c4')
      ctx.translate(0, -23 + 2 * Math.cos(t * 2 * Math.PI))
      ctx.rotate(0.13 * sway)
      const g = ctx.createLinearGradient(0, -17, 0, 2)
      g.addColorStop(0, '#ffecaf')
      g.addColorStop(0.38, hue)
      g.addColorStop(1, '#813754')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-20, 0)
      ctx.bezierCurveTo(-13, -22, 13, -22, 20, 0)
      ctx.fill()
      oval(0, 0, 20, 2, '#ffdc98')
      oval(-6, -9, 4, 2.4, '#fff1c3')
      oval(6, -6, 2.7, 2, '#fff1c3')
      ctx.restore()
    }
  }
}

function drawHeart(x, y) {
  const pulse = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * beatAt(musicTime)), 5)
  ctx.save()
  ctx.translate(x, y)
  glow(0, 0, 45 + 22 * pulse, '#ff244b')
  ctx.scale(1 + pulse * 0.26, 1 + pulse * 0.26)
  ctx.strokeStyle = '#ffdea4'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 15)
  ctx.bezierCurveTo(-31, -7, -9, -22, 0, -10)
  ctx.bezierCurveTo(9, -22, 31, -7, 0, 15)
  ctx.fillStyle = '#ff2554'
  ctx.fill()
  ctx.stroke()
  glow(-4, -6, 9, '#fff6b8')
  ctx.restore()
}

// The last chord. Follow the actual song clock, including hit-stop and loops.
function stepFinale(dt) {
  const d = progress.finale
  const delta = beatAt(musicTime) - beatAt(d.last)
  d.beat += delta >= 0 && delta < 1 ? delta : dt / secondsPerBeat()
  d.last = musicTime
  const solo = phase === 'curtain'
  const step = Math.floor(d.beat)
  if (step > d.step && step <= 3) {
    d.step = step
    const breakApart = step === 3
    const y = breakApart ? -190 : -112
    strikeSound(breakApart ? 3 : step - 1)
    note([0, 146.83, 220, 293.66][step], 0.54, 0.063, breakApart ? 55 : 82)
    if (breakApart)
      for (const [i, pitch] of [294, 440, 587, 740, 880].entries())
        note(pitch, 0.92, 0.047, pitch, (i * secondsPerBeat()) / 4)
    if (!d.reduced) {
      if (solo) shake = breakApart ? 14 : 5
      effects.push({
        ring: true,
        x: d.x,
        y,
        color: breakApart ? cyan : gold,
        size: solo && breakApart ? 610 : 190,
        age: 0,
        life: 0.65,
      })
      burst(d.x, y, breakApart ? 108 : 26, breakApart ? cyan : gold, breakApart ? 590 : 225)
    }
  }
  if (d.beat >= (d.reduced ? 1.5 : 5)) progress.finale = null
}
function drawFinale(ground) {
  const d = progress.finale,
    b = d.beat,
    x = d.x
  const solo = phase === 'curtain'
  const clamp = (v) => Math.min(1, Math.max(0, v))
  const rise = clamp(b - 2),
    split = clamp((b - 3) / 2)
  const y = d.y * (1 - clamp(b) ** 2) - 78 * rise * rise
  const pulse = Math.pow(1 - (b % 1), 3)
  ctx.save()
  if (d.reduced) {
    ctx.globalAlpha = clamp(1 - b / 1.5)
    pose('elder', 11, x, d.y, 298)
    ctx.restore()
    return
  }
  if (solo) {
    ctx.fillStyle = 'rgba(16,3,33,' + 0.55 * clamp(b) * (1 - split) + ')'
    ctx.fillRect(camera - 100, -ground - 100, 1640, H + 200)
  }
  ctx.translate(x, y)
  if (b < 3) {
    ctx.save()
    ctx.rotate(0.045 * Math.sin(b * 10) * pulse)
    ctx.filter = 'brightness(' + (1 + 0.65 * pulse + rise * 1.6) + ')'
    pose('elder', 11, 0, 0, 298)
    ctx.restore()
    // Branching seams run from the exposed heart into the antlers.
    ctx.strokeStyle = '#ffec9b'
    ctx.shadowColor = '#ff7e29'
    ctx.shadowBlur = 10
    ctx.lineWidth = 2 + 2 * pulse
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4
      ctx.beginPath()
      ctx.moveTo(0, -116)
      for (let k = 1; k <= Math.floor(4 * b); k++) {
        const r = k * 10
        ctx.lineTo(Math.cos(a) * r + Math.sin(k * 21 + j) * 7, -116 + Math.sin(a) * r)
      }
      ctx.stroke()
    }
    ctx.shadowBlur = 0
  } else {
    // Keep the original painted bark on each falling fragment.
    const img = images['elder-sheet']
    if (img.naturalWidth)
      for (let i = 0; i < 36; i++) {
        const u = i % 6,
          v = Math.floor(i / 6),
          a = i * 2.4
        ctx.save()
        ctx.globalAlpha = (1 - split) ** 2
        ctx.translate(
          (u - 2.5) * 60 + split * (Math.cos(a) * 145 + 70 * (u - 2.5)),
          (v + 0.5) * 60 - 298 + split * (Math.sin(a) * 210 - 280) + 580 * split * split
        )
        ctx.rotate(split * Math.sin(a) * 6)
        ctx.drawImage(img, 3 * 362 + u * 60, 2 * 362 + v * 60, 60, 60, -30, -30, 60, 60)
        ctx.restore()
      }
  }
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = 1 - split
  glow(0, -116, 50 + 40 * pulse + rise * 84, b < 3 ? '#ff8b38' : '#78ffe2')
  if (b > 2) {
    const width = rise * (1 - split) ** 2
    ctx.fillStyle = '#ffefb2'
    ctx.fillRect(-6 * width, -ground, 12 * width, ground - y)
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4 + b * 0.38
      const r = (solo ? 330 : 155) * (b < 3 ? 1 - rise : split) * (0.6 + (i % 4) * 0.14)
      const sx = r * Math.cos(a),
        sy = -116 + r * 0.56 * Math.sin(a) - split * 105
      glow(sx, sy, 19, '#ffb747')
      ctx.fillStyle = '#ffedaf'
      ctx.font = '25px Georgia'
      ctx.fillText(i % 2 ? '♪' : '♫', sx, sy)
    }
  }
  ctx.restore()
}
