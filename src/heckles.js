// A line belongs to its speaker. It never becomes a permanent spell.
const heckles = {
  any: [
    'l',
    'ez',
    'lol',
    'oof',
    'cope',
    'nah',
    'miss',
    'yawn',
    'noob',
    'ur mom',
    'get gud',
    'too slow',
    'nice aim',
    'you wish',
    'keep up',
    'try again',
    'eyes up',
    'uninstall',
    'need a nap',
    'nice whiff',
    'please stop',
    'you missed',
    'one finger',
    'wrong key',
    'try harder',
    'need a hint',
    'are you lagging',
    'did you sneeze',
    'use your hands',
    'is your caps lock on',
    'try hitting me this time',
    'sir this is a wendys',
    'try a bigger keyboard',
    'did you type that with your elbow',
    'you type like my dad',
    'skill issue',
    'is that a mechanical keyboard',
    'go get an adult',
    'who let you out of the tutorial',
    'use the other hand too lol',
    'are you typing with your face',
    'you missed a key',
    'give your brother the keyboard',
    'oh good you found enter',
    'can you even spell',
    'youre a wizard harry',
    'magic isnt real you idiot',
    'ill treble ur clef',
    'you sound like shit',
    'bruh',
    'its joever',
    'get bent',
    'kysboard',
    'cry more',
    'nice try grandma',
    'bro folded',
    'hunt and peck me daddy',
    'did you just look down to type',
    'nice backspace skills idiot',
    'ur mom types faster',
    'standing desk ass mf',
    'blow your shit smoove off',
    'ima eat your fedora',
    'you smell like a discord mod',
    'gtfo back to reddit',
    'nice dress bro',
    'take off that stupid hat',
    'bro wearing a bathrobe',
    'do you take requests',
    'play freebird',
    'i liked your earlier stuff',
    'is this on spotify',
    'nice 4-inch wand bro',
  ],
  oak: ['shiver me timbers'],
  guard: ['bonk', 'denied', 'nice try nerd', 'hit me nerd'],
  hex: ['duck', 'heads up', 'look up', 'catch this idiot'],
  snail: [
    'im faster',
    'beat my time',
    'im a snail and im winning',
    'take your time darling',
    'you seem slow',
  ],
  moth: ['nice hat', 'nice hat loser', 'eat my dust'],
  mole: ['i dug your grave', 'touch dirt', 'watch your step idiot'],
  griffin: ['no fly zone', 'duck dumbass', 'look up idiot'],
  ghost: ['even dead i type faster', 'your band sucks', 'play something good', 'wrong key'],
  cap: ['eat me', 'eat me nerd', 'try a salad', 'you ate my kids'],
  elder: [
    'i was here when you started typing',
    'your dad types faster with one finger',
    'i remember your first typo',
    'i taught your dad',
    'go back to wizard school',
    'i was there when you peaked',
    'get off my lawn',
    'your free trial has expired',
  ],
  rain: ['i just did my hair', 'great now you smell worse', 'this voids the warranty'],
  berry: ['gimme', 'you gonna eat that', 'you gonna finish that'],
  stone: ['nice rock', 'more rocks', 'another fucking rock', 'what are you a geologist'],
  immortal: ['cheater', 'oh come on', 'my uncle works here'],
  machines: [
    'i run on windows vista',
    'i mined bitcoin on your laptop',
    'i am legally a toaster',
    'i accept all cookies',
    'i replaced you at work',
    'im sorry dave',
  ],
  bot: [
    'beep boop',
    'bot diff',
    'i passed the captcha',
    'i smell your keyboard',
    'try unplugging me',
  ],
  drone: [
    'i saw that',
    'eyes up',
    'i saw you look down',
    'your webcam is on',
    'i see your bald spot',
  ],
  king: [
    'is that a mechanical keyboard',
    'check your spam folder',
    'i know your search history',
    'i sold your search history to your mom',
    'i own your printer',
    'your password is password',
    'i deleted your save',
  ],
  typo: ['oops', 'typo', 'you need a minute', 'sound it out', 'bless you'],
}
// One-shot comments are tied to the action that provoked them. Never
// replace a live reply or queue a backlog during a quiet demonstration.
const reactions = {
  typo: ['gesundheit'],
  doubleTypo: ['take your time sweetheart'],
  tripleTypo: ['does someone need a little break'],
  zaps: ['oh wow another zap', 'do you know a second spell'],
  berry: ['fatass'],
  seconds: ['leave some for the rest of us'],
  rain: ['i just washed my fucking hair'],
  hack: ['bro we worked together', 'judas'],
  shutdown: ['that was my mother', 'where do babies come from now'],
  jam: ['my balls'],
  seal: ['who turned off the hot water'],
  magnetize: ['not again'],
  wings: ['give those back you dick'],
  lastLife: ['say hi to my grandma'],
  cheat: ['oh so were cheating now'],
  retry: ['look who came crawling back'],
  book: ['open book exam huh'],
  fast: ['go outside'],
}
function reactTo(key) {
  progress.remark = { key, until: time + 6 }
}
function noticeCast(action, typo) {
  const verb = action?.verb
  if (typo) {
    progress.mistakes = (progress.mistakes || 0) + 1
    if (progress.mistakes <= 3) reactTo(['typo', 'doubleTypo', 'tripleTypo'][progress.mistakes - 1])
  } else progress.mistakes = 0
  progress.zaps = verb === 'spark' && !action.target?.charged ? (progress.zaps || 0) + 1 : 0
  if (typo) return
  if (progress.zaps === 3) reactTo('zaps')
  if (verb === 'take' && action.target?.noun === 'berry') {
    progress.berries = (progress.berries || 0) + 1
    reactTo(progress.berries === 1 ? 'berry' : 'seconds')
  }
  if (action?.target?.noun === 'wings') reactTo('wings')
  if (['rain', 'jam', 'magnetize', 'seal', 'hack', 'hackDrone'].includes(verb))
    reactTo(verb === 'hackDrone' ? 'hack' : verb)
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
// Printed text is a commitment. Budget it once, before the bubble appears.
// Reserve time to notice it and type Enter. A dash can leave no fair reply.
function replyWindow(f, stage, incoming, nextOrb) {
  const distance = Math.max(0, f.x - (f.boss ? 335 : 275))
  const walk = distance / f.speed
  let seconds = walk
  if (f.dash || f.windup > 0) seconds = (f.windup || 0) + distance / dashSpeed
  else if (!f.rushed) {
    const machine = f.role === 'bot' || f.role === 'mole'
    const rushAt = machine ? 1100 : (stage.rushAt ?? 1030)
    if (machine || (!stage.quiet && (!f.role || (f.role === 'guard' && !f.guard)) && f.x > 570)) {
      const delay = Math.max(0, f.x - rushAt) / f.speed
      seconds =
        delay + (f.windupLength ?? (machine ? 3.5 : 2.65)) + (Math.min(f.x, rushAt) - 275) / dashSpeed
    }
  }
  seconds /= enemySpeed
  if (incoming) seconds = Math.min(seconds, incoming.duration * (1 - incoming.t))
  else if (
    f.dynamo ||
    f.boss ||
    f.role === 'hex' ||
    f.role === 'ghost' ||
    (f.role === 'drone' && f.wet <= 0)
  ) {
    seconds = Math.min(seconds, nextOrb / enemySpeed + orbFlight(stage, f))
  }
  return seconds
}
function tauntBudget(f, stage, incoming, nextOrb = Infinity, others = []) {
  const boss = f.boss || f.role === 'king'
  const cap = boss
    ? 40
    : f.role === 'oak'
      ? 17
      : !f.role
        ? f.stumble > 0
          ? 11
          : 8
        : f.max >= 6
          ? 25
          : 16
  const wpm = boss ? 60 : stage.quiet ? 30 : 45
  let seconds = replyWindow(f, stage, incoming, nextOrb)
  for (const other of others) {
    if (other !== f && !other.reversed && !other.flurry && !other.frozen && other.x < 1430)
      seconds = Math.min(seconds, replyWindow(other, stage, incoming, nextOrb))
  }
  const limit = Math.min(cap, Math.floor(((seconds - 0.75) * wpm) / 12) - 1)
  return { limit, wpm, seconds }
}
function pickHeckle(f, context, limit) {
  if (limit < 1) return
  if (f.role === 'oak' && !f.spoke && limit >= heckles.oak[0].length) return heckles.oak[0]
  if (f.stumble > 0 && limit >= 11) return 'skill issue'
  // Short emergency replies are reserved for short windows. Keep the
  // speaker's own voice and situational jokes within the same ceiling.
  const min = Math.max(1, Math.floor(limit * 0.55))
  const pool = (key) => (heckles[key] || []).filter((s) => s.length >= min && s.length <= limit)
  const fresh = (rows) => rows.filter((s) => !recentLines.has(s))
  const generic = pool('any')
  const personal = fresh([
    ...pool(f.role),
    ...(['bot', 'drone', 'king'].includes(f.role) ? pool('machines') : []),
  ])
  const situational = fresh(pool(context))
  const choices = situational.length
    ? situational
    : personal.length && Math.random() < 0.75
      ? personal
      : fresh(generic)
  const options = choices.length ? choices : generic
  return options[Math.floor(Math.random() * options.length)]
}
function rememberLine(line) {
  recentLines.add(line)
  if (recentLines.size > 20) recentLines.delete(recentLines.values().next().value)
}
function updateHeckles() {
  const reaction = progress.remark
  if (reaction && time > reaction.until) progress.remark = null
  const observing = stages[level].focus && progress.opening?.active
  if (phase !== 'playing' || (observing && !progress.remark)) {
    heckle = null
    return
  }
  nextHeckle ??=
    time +
    (foes[0]?.role === 'oak' || foes.some((f) => f.boss || f.role === 'king')
      ? 0.55
      : level === 0
        ? 1.7
        : 2.5)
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
  const pending = progress.remark
  if (progress.safe > 0 || (!pending && time < nextHeckle) || foes.some((f) => f.eclipse > 0)) return
  const candidates = foes.filter(
    (f) => !f.silent && f.x > 320 && f.x < 1340 && !f.flurry && !f.reversed && !f.frozen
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
  const { limit, wpm, seconds } = tauntBudget(speaker, stages[level], orb, orbTimer, foes)
  let line
  if (pending && !rock && speaker.role !== 'oak') {
    const fresh = reactions[pending.key].filter((text) => !recentLines.has(text))
    progress.remark = null
    if (fresh.length) {
      line = fresh[Math.floor(Math.random() * fresh.length)]
      // A remark that cannot be answered fairly is just a passing quote.
      // Only a timed speech bubble ever asks for a comeback.
      if (observing || line.length > limit) {
        if (seconds > 1.5) {
          const duration = Math.min(seconds, 1.5 + line.length / 20)
          progress.aside = { speaker, line, end: time + duration }
          rememberLine(line)
          nextHeckle = time + 3
        }
        return
      }
    }
  }
  if (observing) return
  line ??= pickHeckle(speaker, context, limit)
  if (!line) return
  speaker.spoke = true
  rememberLine(line)
  const duration = Math.min(seconds, Math.max(3, 1.9 + ((line.length + 1) * 12) / wpm))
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
  progress.zaps = progress.mistakes = 0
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
  const aside = progress.aside
  if (!heckle && aside && phase === 'playing' && time < aside.end && foes.includes(aside.speaker)) {
    const { speaker: f, line, end } = aside
    ctx.save()
    ctx.font = 'bold italic 26px Georgia'
    ctx.textAlign = 'center'
    ctx.globalAlpha = Math.min(1, (end - time) * 4)
    const text = '“' + line + '”'
    const margin = ctx.measureText(text).width / 2 + 68
    const x = Math.min(camera + 1440 - margin, Math.max(camera + margin, f.x))
    const y = Math.max(-g * 0.73, f.y - (f.boss || f.role === 'king' ? 310 : 215))
    ctx.lineWidth = 7
    ctx.strokeStyle = '#0a0922'
    ctx.strokeText(text, x, y)
    ctx.fillStyle = '#ffe0ef'
    ctx.fillText(text, x, y)
    ctx.restore()
  }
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
    f.y -
      (f.boss
        ? 406
        : f.role === 'king'
          ? 353
          : f.role === 'oak'
            ? 320
            : visitors[f.role]
              ? 284
              : 247)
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
