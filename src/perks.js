// Combat state lives separately from the spellbook, which survives a restart.
const perkBook = {
  variety: [
    'One Hit Wonder',
    'The first hit from each attack verb per wave deals +1 damage to its target.',
    '✦',
  ],
  encore: ['Encore', 'Survive one lethal hit per world with a single heart.', '♥'],
  pitch: ['Absolute Pitch', 'Breaking a ward slows its owner for four seconds.', '♯'],
  weather: ['Perfect Weather', 'Rain and steam soak for twelve seconds.', '☂'],
  keyboard: [
    'Keyboard Warrior',
    'Return a heckle of 16 or more characters to recover a heart.',
    '♫',
  ],
  soundcheck: ['Soundcheck', 'Start each wave with two clean casts already on your streak.', '♬'],
  respite: ['Fermata', 'New combos and comebacks slow the pack for an extra second.', '♪'],
}
function newRun() {
  return {
    perks: new Set(),
    combos: new Set(),
    comeback: '',
    legacy: unlocked,
    mana: 1,
    sparks: 2,
    rewards: new Map(),
    rescued: new Set(),
    verbs: new Set(),
    safe: 0,
    breath: 0,
  }
}
let progress = newRun()
function startMeasure() {
  progress.verbs.clear()
  progress.sparks = 2
  if (progress.legacy.has('recall')) progress.mana = Math.max(1, progress.mana)
  progress.safe = progress.breath = 0
  if (progress.perks.has('soundcheck')) streak = Math.max(streak, 2)
}
function breathingRoom(seconds) {
  progress.breath = Math.max(progress.breath, seconds + Number(progress.perks.has('respite')))
}
function rewardComeback(line) {
  if (line.length > progress.comeback.length) progress.comeback = line
  breathingRoom(1.3)
  if (progress.perks.has('keyboard') && line.length >= 16 && life < 5) {
    life++
    float(178, -208, '+ ♥', gold)
  }
  return progress.legacy.has('retort') ? 1 : 0
}
function grantPerk(wave, random = Math.random) {
  if (wave % 3 || wave >= waves.length || progress.rewards.has(wave)) return
  const pool = Object.keys(perkBook).filter((id) => !progress.perks.has(id))
  if (!pool.length) return
  const id = pool[Math.floor(random() * pool.length)]
  progress.rewards.set(wave, id)
  progress.perks.add(id)
  return id
}

// The reveal rides the existing walk, including special world crossings.
function drawReward() {
  if (phase !== 'walking') return
  const id = progress.rewards.get(level + 1)
  if (!id) return
  const [title, description, icon] = perkBook[id]
  const enter = 1 - (1 - Math.min(1, transition / 0.14)) ** 3
  const exit = Math.max(0, (transition - 0.86) / 0.14) ** 2
  const pulse = Math.cos(beatAt(musicTime) * Math.PI * 2)
  ctx.save()
  ctx.globalAlpha = enter * (1 - exit)
  ctx.translate(720, H * 0.27 - 56 * (1 - enter + exit))
  const wash = ctx.createLinearGradient(-480, 0, 480, 0)
  for (const [x, a] of [
    [0, 0],
    [0.18, 0.88],
    [0.5, 0.96],
    [0.82, 0.88],
    [1, 0],
  ])
    wash.addColorStop(x, 'rgba(6,22,32,' + a + ')')
  ctx.fillStyle = wash
  ctx.fillRect(-480, -52, 960, 104)
  ctx.textAlign = 'center'
  ctx.fillStyle = gold
  ctx.font = 'bold 34px Georgia'
  ctx.fillText(icon + '  ' + title, 0, -4)
  ctx.font = '21px Georgia'
  ctx.fillStyle = '#fff6db'
  ctx.fillText(description, 0, 30, 755)
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    ctx.fillStyle = gold
    ctx.fillRect(0, -52, 330 * enter, 2)
    ctx.fillRect(0, 50, 330 * enter, 2)
    ctx.translate(330 * enter, 0)
    glow(0, 0, 32 + 6 * pulse, '#ffc450')
    quaver(0, 4 * pulse, 1.35, 0.2 * pulse, gold)
    ctx.restore()
  }
  ctx.restore()
}
function perkList() {
  if (!progress.perks.size) return ''
  return (
    '<h3>Run perks</h3>' +
    [...progress.perks]
      .map((id) => {
        const [title, desc] = perkBook[id]
        return '<article><strong>' + title + '</strong><span>' + desc + '</span></article>'
      })
      .join('')
  )
}
