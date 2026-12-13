// Illustrative player assumptions, not measurements. Each vocabulary is
// ordered by preference. The driver filters it against the scene at decision
// time, then the world keeps moving for every typed character.
const basics = ['break shield', 'reflect', 'throw rock', 'fire enemy', 'throw barrel', 'shoot']
const regular = [
  'burn vines',
  'reflect',
  'reverse',
  'harvest spores',
  'grow seeds',
  'steal fire',
  'shatter shield',
  'zap heart',
  'break shell',
  'charge crystal',
  'blast crystal',
  'take flute',
  'play flute',
  'oil',
  'burn enemy',
  'rain',
  'volt',
  'throw big stone',
  ...basics,
]
const practiced = [
  'hack bot',
  'close valve',
  'weld scrap',
  'vent steam',
  'reverse belt',
  'activate magnet',
  'reverse fan',
  'slam piston',
  'charge coil',
  'burn vines',
  'ring bell',
  'take bell',
  'absorb',
  'reverse',
  'zap heart',
  'break shell',
  'charge crystal',
  'blast crystal',
  'harvest spores',
  'grow seeds',
  'burn vines',
  'feed mole',
  'take berry',
  'play flute',
  'take flute',
  'overload',
  'take battery',
  'steal fire',
  ...regular,
]
const profiles = [
  { wpm: 30, think: 1.9, typo: 0.12, vocabulary: basics },
  { wpm: 45, think: 1.25, typo: 0.09, vocabulary: regular },
  { wpm: 60, think: 0.85, typo: 0.06, vocabulary: practiced },
  { wpm: 90, think: 0.55, typo: 0.04, vocabulary: practiced },
]

// Stay inside both the camera and the combat boundary. A finishing flurry
// can leave a sprite on screen after all its remaining health is committed.
function botTarget(f) {
  const x = 720 + (f.x - camera - 720) * zoom
  return (
    x > 0 &&
    x < 1440 &&
    f.x <= 1450 &&
    !f.waiting &&
    !f.entering &&
    !f.reversed &&
    f.hp > (f.flurry?.remaining || 0)
  )
}
function planReply(player) {
  if (heckle && botTarget(heckle.speaker)) {
    const { speaker, line, end } = heckle
    const key = 12 / player.wpm
    const windowLeft = end - time
    // The game grants two extra seconds once three matching letters are visible.
    const grace = line.trim().length >= 3 && windowLeft > 3 * key ? 2 : 0
    const safe = tauntBudget(speaker, stages[level], orb, orbTimer, foes).seconds
    if ((line.length + 1) * key + 0.08 < Math.min(windowLeft + grace, safe))
      return { intended: line, reply: heckle }
  }
}
function planTurn(player) {
  if (progress.plant?.printing) {
    if (graph.select('magnet').length && foes.some(botTarget))
      return { intended: 'activate magnet', objective: true }
    if (progress.plant.lift?.group.some((f) => f.magnetized)) return
    return {
      intended: graph.select('cable').length ? 'cut cable' : 'break assembly',
      objective: true,
    }
  }
  const reply = planReply(player)
  if (reply) return reply
  if (!foes.some(botTarget)) {
    if (orb && orb.x > 235 && orb.x < 1440)
      return {
        intended: life < 5 && player.vocabulary.includes('absorb') ? 'absorb' : 'shoot',
        incoming: orb,
      }
    return
  }
  const intended = chooseSpell(player)
  if (!intended) return
  return spellTurn(intended)
}
function spellTurn(intended, action = graph.resolve(intended)) {
  const part = ['rotor', 'coolant', 'dynamo'].includes(action?.target?.noun)
    ? action.target.noun
    : null
  return { intended, part, incoming: orb && action?.target === orb ? orb : null, aim: action?.aim }
}
function stillRelevant(turn) {
  if (turn.objective) return !!progress.plant?.printing
  if (turn.reply) return turn.reply === heckle && botTarget(turn.reply.speaker)
  if (turn.part && !graph.select(turn.part).length) return false
  if (turn.incoming) return turn.incoming === orb
  if (turn.aim) {
    const target = selectFoe(foes, turn.aim)
    return !!target && botTarget(target)
  }
  return foes.some(botTarget)
}
function chooseSpell(player) {
  const king = foes.find((f) => f.role === 'king' && botTarget(f))
  if (king) {
    if (king.dynamo && king.wet > 0)
      return graph.select('coil').length ? 'charge coil' : 'zap dynamo'
    if (
      king.dynamo &&
      (!graph.select('valve').length || !player.vocabulary.includes('vent steam')) &&
      graph.select('coolant').length
    )
      return 'vent coolant'
    if (
      king.rotor &&
      !king.guard &&
      (!graph.select('piston').length || !player.vocabulary.includes('slam piston')) &&
      !progress.plant.press
    )
      return 'jam rotor'
  }
  const options = graph.choices()
  return player.vocabulary.find((word) => {
    if (progress.sparks < 1) {
      const action = graph.resolve(word)
      if (action && usesSpark(action)) return false
    }
    if (word === 'weld scrap' && (crystalWard || life > 2)) return false
    if (word === 'absorb' && life === 5) return false
    if (word === 'zap heart') return !!selectFoe(foes, 'heart')
    if (word === 'feed mole' && !selectFoe(foes, 'mole')) return false
    if (word === 'take bell' && foes.some((f) => f.boss && !f.eclipse)) return false
    if (word === 'overload' && !rain && moisture) return false
    if (word === 'take berry' && !selectFoe(foes, 'mole')) return false
    if (word === 'take bell' && graph.select('held')[0]?.noun === 'flute') return false
    return options.has(graph.normalize(word))
  })
}
function thinkingDelay(player, random) {
  return player.think * (0.65 + 0.7 * random())
}
function typeSpell(player, text, random) {
  if (random() >= player.typo) return text
  const pos = Math.floor(random() * text.length)
  return text.slice(0, pos) + (text[pos] === 'x' ? 'z' : 'x') + text.slice(pos + 1)
}
if (typeof module !== 'undefined') module.exports = { profiles }
