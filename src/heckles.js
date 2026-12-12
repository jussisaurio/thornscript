// A line belongs to its speaker. It never becomes a permanent spell.
const heckles = {
  any: [
    'you type like my dad',
    'skill issue',
    'is that a mechanical keyboard',
    'go get an adult',
    'who let you out of the tutorial',
    'try using both hands',
    'are you typing with your face',
    'you missed a key',
    'give your brother the keyboard',
    'oh good you found enter',
  ],
  oak: ['shiver me timbers'],
  guard: ['nice try nerd', 'try hitting me this time', 'sir this is a wendys'],
  hex: ['check your spam folder', 'catch this idiot', 'i know your search history'],
  snail: ['im a snail and im winning', 'take your time darling', 'you seem slow'],
  moth: ['nice hat loser', 'is that your best spell', 'im eating your cape'],
  mole: ['i dug your grave', 'touch dirt', 'watch your step idiot'],
  griffin: ['no fly zone', 'duck dumbass', 'look up idiot'],
  ghost: ['even dead i type faster', 'your band sucks', 'play something good', 'wrong key'],
  cap: ['eat me nerd', 'try a salad', 'you just inhaled my kids'],
  elder: [
    'i taught your dad',
    'go back to wizard school',
    'i was there when you peaked',
    'get off my lawn',
    'your free trial has expired',
  ],
  rain: ['i just did my hair', 'great now you smell worse', 'this voids the warranty'],
  berry: ['you gonna eat that', 'you gonna finish that'],
  stone: ['another fucking rock', 'what are you a geologist'],
  immortal: ['oh come on', 'my uncle works here'],
  bot: ['i passed the captcha', 'i can smell your keyboard', 'try unplugging me'],
  drone: ['i saw you look down', 'your webcam is on', 'i can see your bald spot'],
  king: ['i own your printer', 'your password is password', 'i deleted your save'],
  typo: ['you need a minute', 'sound it out', 'bless you'],
}
let heckle = null,
  nextHeckle = 0,
  previousLine = '',
  lastRemark = '',
  rocksThrown = 0
const recentLines = new Set()
function resetHeckles() {
  heckle = null
  previousLine = lastRemark = ''
  rocksThrown = 0
  nextHeckle = null
}
function updateHeckles() {
  if (phase !== 'playing') {
    heckle = null
    return
  }
  nextHeckle ??= time + (foes[0]?.role === 'oak' ? 0.55 : level === 0 ? 1.7 : 2.5)
  // The second rock is the setup. Don't talk over an answer in progress.
  const rock = lastRemark === 'stone'
  const replying =
    heckle && input.value.trim() && heckle.line.startsWith(input.value.trim().toLowerCase())
  if (rock && !replying) nextHeckle = time
  if (heckle) {
    const { speaker, line, end } = heckle
    const prefix = input.value.trim().toLowerCase()
    const grace = prefix.length >= 3 && line.startsWith(prefix) ? 2 : 0
    if (foes.includes(speaker) && !speaker.reversed && time < end + grace && (!rock || replying))
      return
    previousLine = line
    heckle = null
    nextHeckle = time + (rock ? 0 : lastRemark ? 1.5 : 8)
  }
  if (time < nextHeckle || foes.some((f) => f.eclipse > 0)) return
  const candidates = foes.filter(
    (f) => f.x > 320 && f.x < 1340 && !f.flurry && !f.reversed && !f.frozen
  )
  const speaker =
    candidates.find((f) => f.boss || f.role === 'king') ||
    candidates.find((f) => f.windup > 0) ||
    candidates[0]
  if (!speaker) return
  const context = rock
    ? 'stone'
    : unlimitedHearts
      ? 'immortal'
      : lastRemark || (graph.select('held')[0]?.noun === 'berry' ? 'berry' : rain ? 'rain' : '')
  const fresh = (key) => (heckles[key] || []).filter((s) => !recentLines.has(s))
  const options = [fresh(context), fresh(speaker.role), fresh('any'), heckles.any].find(
    (rows) => rows.length
  )
  const line =
    speaker.role === 'oak' && !speaker.spoke
      ? heckles.oak[0]
      : speaker.stumble > 0
        ? 'skill issue'
        : options[Math.floor(Math.random() * options.length)]
  speaker.spoke = true
  recentLines.add(line)
  if (recentLines.size > 20) recentLines.delete(recentLines.values().next().value)
  const duration = 4 + line.length * 0.23
  heckle = { speaker, line, start: time, end: time + duration, duration }
  lastRemark = ''
  note(speaker.boss ? 125 : 320, 0.12, 0.038, speaker.boss ? 80 : 530)
}
function answerHeckle(phrase) {
  if (!heckle || phrase !== heckle.line) {
    // A reply already under way can outlive its speaker.
    if (!previousLine || phrase !== previousLine) return false
    input.value = ''
    tell('Too late · the moment passed')
    refresh()
    return true
  }
  const { speaker: f, line } = heckle
  heckle = null
  nextHeckle = time + 10
  input.value = ''
  if (!foes.includes(f) || f.reversed) {
    refresh()
    return true
  }
  const extra = rewardComeback(line)
  casts++
  cleanCast()
  castFlash = 0.35
  f.windup = 0
  f.dash = false
  f.cast = 0
  delete f.hitAt
  f.root = Math.max(f.root, 1.5)
  if (orb?.caster === f) clearOrb()
  syncRush()
  const damage = 2 + Math.floor(line.length / 8) + extra
  strike(f, damage, '#ff9bde', f.boss ? 26 : 95, true)
  combo('Last word', 'Type a heckler’s line back to interrupt them')
  const comeback = line === 'is that a mechanical keyboard' ? 'we can all hear it' : 'Silenced!'
  float(Math.min(camera + 1240, f.x), f.y - (f.boss ? 310 : 196), comeback, '#ffbde6')
  refresh()
  return true
}
function drawHeckle(g) {
  if (!heckle || phase !== 'playing') return
  const { speaker: f, line, start, end, duration } = heckle
  if (!foes.includes(f)) return
  ctx.save()
  ctx.globalAlpha = 1
  ctx.font = 'bold 27px Georgia'
  ctx.textAlign = 'left'
  const width = ctx.measureText(line).width + 50
  const left = Math.max(camera + 12, Math.min(camera + 1428 - width, f.x - width / 2))
  const top = Math.max(
    -g * (f.boss ? 0.62 : 0.77),
    f.y - (f.boss ? 406 : f.role === 'oak' ? 320 : visitors[f.role] ? 284 : 247)
  )
  const tail = Math.max(26, Math.min(width - 26, f.x - left))
  ctx.translate(left, top + Math.max(0, 1 - (time - start) * 7) ** 2 * 20)
  ctx.strokeStyle = '#2d1125'
  ctx.lineWidth = 5
  ctx.fillStyle = '#fff0c9'
  ctx.beginPath()
  ctx.roundRect(0, 0, width, 62, 18)
  ctx.stroke()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(tail - 16, 59)
  ctx.lineTo(tail + 4, 81)
  ctx.lineTo(tail + 13, 59)
  ctx.stroke()
  ctx.fill()
  ctx.fillStyle = '#32112b'
  ctx.fillText(line, 25, 39)
  const prefix = input.value.toLowerCase().trimStart()
  if (prefix && line.startsWith(prefix)) {
    ctx.fillStyle = '#008067'
    ctx.fillText(prefix, 25, 39)
  }
  ctx.fillStyle = '#cf4270'
  ctx.fillRect(20, 51, (width - 40) * Math.max(0, (end - time) / duration), 4)
  ctx.restore()
}
