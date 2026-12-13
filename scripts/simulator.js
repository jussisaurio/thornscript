// Load the browser scripts in the same order as index.html. Keep the actual
// parser, cast, enemy AI, physics, hit-stop, weather and wave completion logic.
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const root = join(__dirname, '..')
const source = (file) => readFileSync(join(root, file), 'utf8')
function createSimulator({ content, stage } = {}) {
  const elements = new Map()
  // Execute drawing code in transition tests without requiring a graphics device.
  const pen = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      measureText: () => ({ width: 42 }),
    },
    { get: (target, key) => target[key] ?? (() => {}) }
  )
  function getElementById(id) {
    if (!elements.has(id))
      elements.set(id, {
        value: '',
        getContext() {
          return pen
        },
        focus() {},
        select() {},
        classList: { toggle() {} },
      })
    return elements.get(id)
  }
  const context = vm.createContext(vm.constants?.DONT_CONTEXTIFY)
  Object.assign(context, {
    structuredClone,
    document: { getElementById },
    window: {},
    Image: class {
      naturalWidth = 1448
    },
    devicePixelRatio: 1,
    innerWidth: 1440,
    innerHeight: 850,
    performance: { now: () => 0 },
    requestAnimationFrame() {},
    clearTimeout() {},
    setTimeout() {},
  })
  // One lexical scope keeps hot game functions out of the VM global proxy.
  // Preserve browser ordering, with a separate realm and RNG for each simulator.
  const scripts = Array.from(source('index.html').matchAll(/<script src="([^"]+)"/g), ([, file]) =>
    source(file.split('?')[0])
  )
  const load = vm.compileFunction(
    scripts.join('\n;\n') + '\n;return (' + driver.toString() + ')(scenario)',
    ['simulationContent', 'scenario'],
    { parsingContext: context, filename: 'simulation.js' }
  )
  return load(structuredClone(content), structuredClone(stage))
}

function driver(scenario) {
  if (scenario) {
    stageIndex[scenario.id] = stages.length
    stages.push(scenario)
    waves.push(scenario.pack)
    clearings.push(scenario.items)
  }
  updateEffects = () => {
    effects.length = 0
  }
  // Mute presentation only. The real impact() still sets the freeze timer.
  showIntermission = (onContinue) => onContinue()
  refresh = tell = note = burst = float = () => {}
  modal = (kind) => {
    mode = kind
  }
  let rng
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296
  function start(wave, variant, seed) {
    rng = seed >>> 0
    runNumber = variant - 1
    journal.clear()
    learned.clear()
    mode = null
    time = 0
    selected.clear()
    discoveries.clear()
    reset()
    if (wave > 1) {
      level = wave - 1
      loadWave()
      phase = 'playing'
    } else {
      phase = 'playing'
      musicTime = soundtrack[0].marks[0] + (soundtrack[0].marks[1] - soundtrack[0].marks[0]) / 2
    }
  }
  function candidates() {
    const phrases = new Set()
    function collect() {
      for (const [text, action] of graph.choices()) {
        if (graph.resolve(text)?.phrase !== action.phrase) continue
        if (text === action.phrase || text.length < action.phrase.length) phrases.add(text)
        if (action.verb === 'throw' && !action.mods.length)
          for (const v of ['lob', 'yeet', 'toss', 'hurl']) phrases.add(v + ' ' + action.target.noun)
      }
    }
    for (let w = 1; w <= waves.length; w++) {
      start(w, 0, 1)
      collect()
    }
    // Probe newly unlocked actions using one-step transformations.
    for (const text of [...phrases]) {
      start(1, 0, 1)
      if (!graph.resolve(text)) continue
      input.value = text
      cast()
      collect()
    }
    // Follow material chains, including multi-step transformations.
    for (const [w, actions] of [
      [12, ['take berry']],
      [13, ['take bell']],
      [14, ['take flute']],
      [16, ['take battery']],
      [7, ['steal fire']],
      [8, ['harvest spores', 'grow seeds']],
      [9, ['break shell', 'spark crystal']],
    ]) {
      start(w, 0, 1)
      for (const action of actions) {
        input.value = action
        cast()
        collect()
      }
    }
    start(4, 0, 1)
    for (let i = 0; i < 20 && life; i++) {
      for (let j = 0; j < 15 && life; j++) tick(1 / 60)
      collect()
    }
    // Try concise synonyms as well. Shorter phrases have a real timing benefit.
    for (const text of [...phrases]) {
      const compact = compactPhrase(text)
      const normalized = graph.normalize(text)
      if (normalized === graph.normalize(compact)) phrases.add(compact)
      const first = text.split(' ')[0]
      if (normalized === graph.normalize(first)) phrases.add(first)
    }
    for (const target of ['shield', 'farthest enemy', 'caster', 'elder']) {
      for (const action of ['throw rock', 'yeet barrel', 'zap'])
        phrases.add(action + ' at ' + target)
    }
    // Include long natural requests as well as their short equivalents.
    for (const text of [...phrases])
      if (text.startsWith('call ')) phrases.add('summon ' + text.slice(5))
    return [...phrases].sort()
  }
  const countResources = () =>
    [...graph.nodes.values()].filter(
      (o) => (props.has(o.noun) && o.noun !== 'ash') || progress.plant?.controls.includes(o.noun)
    ).length
  // Printed reinforcements can never farm search score or count as a clear.
  const remainingHp = () =>
    foes
      .concat(progress.reserve)
      .reduce((sum, f) => sum + (f.printed ? 0 : f.hp), Number(!!progress.plant?.printing) * 4)
  const cleared = () => !foes.length && !progress.reserve.length && !progress.plant?.printing
  // A priority list is a policy, not a rotation. Reconsider after each cast
  // and wait if no rule applies. Never grant unlisted boss or ward counters.
  function priorityTurn(player) {
    for (const word of player.priority) {
      if (word === '@reply') {
        const reply = planReply(player)
        if (reply) return reply
        continue
      }
      const action = graph.resolve(word)
      if (!action || (usesSpark(action) && progress.sparks < 1)) continue
      if (action.aim && !selectFoe(foes, action.aim)) continue
      if (action.verb === 'feed' && !hungry(action)) continue
      if (machineBlock(action)) continue
      const turn = spellTurn(word, action)
      if (['shutdown', 'sabotage'].includes(action.verb)) turn.objective = true
      if (stillRelevant(turn)) return turn
    }
  }
  function run(
    loop,
    {
      wave = 1,
      variant = 0,
      seed = 1,
      wpm = 60,
      seconds = waves[wave - 1].some((row) => row[3] === 'elder') ? 70 : 32,
      hz = 60,
      trace = false,
      guard = false,
      player = null,
      priority = null,
      perks = [],
      simulateRewards = false,
    } = {}
  ) {
    if (priority) {
      if (player || guard || loop.length) throw Error('Use one policy per run')
      player = { wpm, think: 0.2, typo: 0, priority }
    }
    start(wave, variant, seed)
    for (const id of perks) {
      if (!Object.hasOwn(perkBook, id)) throw Error('Unknown perk ' + id)
      progress.perks.add(id)
    }
    if (simulateRewards) {
      let state = seed ^ 0x20c25
      const draw = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
      for (let prior = 3; prior < wave; prior += 3) {
        grantPerk(prior, draw)
      }
    }
    const startingPerks = [...progress.perks]
    startMeasure()
    const usedRules = priority && new Set()
    let typos = 0,
      thinking = 0
    // Separate from the game RNG so particle count never changes the next error.
    let noise = seed ^ 0x98f1b1
    const random = () => ((noise = Math.imul(noise, 1664525) + 1013904223) >>> 0) / 4294967296
    if (player) {
      wpm = player.wpm
      recentLines.clear()
    }
    let frames = 0,
      index = 0,
      misses = 0,
      events = [],
      low = life,
      keys = 0,
      spent = 0
    const initial = remainingHp()
    const active = () => life > 0 && phase === 'playing' && frames < seconds * hz
    function advance(duration) {
      for (let i = 0; i < duration && active(); i++) {
        tick(1 / hz)
        if (player) updateHeckles()
        frames++
        low = Math.min(low, life)
      }
    }
    while (active()) {
      let intended, turn
      if (player) {
        const delay = Math.round(hz * thinkingDelay(player, random))
        advance(delay)
        if (!active()) break
        thinking += delay / hz
        turn = priority ? priorityTurn(player) : planTurn(player)
        intended = turn?.intended
        if (!intended) {
          advance(Math.ceil(hz * (priority ? 0.1 : 0.5)))
          continue
        }
      } else intended = guard && ward ? 'break shield' : loop[index++ % loop.length]
      const text = player ? typeSpell(player, intended, random) : intended
      if (text !== intended) typos++
      if (player) {
        // Feed the live prefix to the same reply grace clock as the browser.
        const startFrame = frames
        for (let i = 1; i <= text.length + 1 && active(); i++) {
          advance(startFrame + Math.ceil((i * 12 * hz) / wpm) - frames)
          if (!active() || !stillRelevant(turn)) break
          keys++
          if (i <= text.length) input.value = text.slice(0, i)
        }
        if (!active()) break
        if (!stillRelevant(turn)) {
          input.value = ''
          continue
        }
      } else advance(Math.ceil(((text.length + 1) * 12 * hz) / wpm))
      if (!active()) break
      const before = casts,
        resources = countResources(),
        wet = rain
      if (priority && !turn.reply && !graph.resolve(text)) {
        input.value = ''
        continue
      }
      if (player) submitSpell()
      else {
        keys += text.length + 1
        input.value = text
        cast()
      }
      if (priority && before !== casts) usedRules.add(turn.reply ? '@reply' : intended)
      if (before === casts) misses++
      else spent += Math.max(0, resources - countResources()) + Number(wet && !rain)
      if (trace)
        events.push({
          at: +(frames / hz).toFixed(2),
          text,
          intended,
          ...(priority ? { rule: turn.reply ? '@reply' : intended } : {}),
          accepted: before !== casts,
          life,
          kills,
          streak,
          mana: progress.mana,
          sparks: +progress.sparks.toFixed(3),
        })
    }
    const hp = remainingHp()
    return {
      wave,
      variant,
      seed,
      wpm,
      guard,
      keys,
      spent,
      initial,
      enemies: waves[wave - 1].length,
      win: cleared(),
      life,
      low,
      kills,
      casts,
      misses,
      typos,
      thinking,
      ...(priority ? { usedRules: [...usedRules] } : {}),
      remainingWards: foes.filter((f) => f.guard).length,
      damage: initial - hp,
      seconds: +(frames / hz).toFixed(2),
      ...(trace
        ? {
            events,
            shielded: !!graph.select('cable').length,
            printing: !!progress.plant?.printing,
            produced: progress.plant?.produced,
            floor: progress.plant?.floor,
            scrap: graph.select('wreck').length,
            protected: crystalWard,
            perks: startingPerks,
            held: graph.select('held')[0]?.noun,
            combos: [...journal.keys()],
            foes: foes.map((f) => ({
              rotor: f.rotor,
              dynamo: f.dynamo,
              act: f.act,
              eclipse: f.eclipse,
              hp: f.hp,
              guard: f.guard,
              x: Math.round(f.x),
              wet: f.wet > 0,
              oiled: !!f.oil,
              clamped: f.clamped > 0,
              rootSeconds: Math.max(0, f.root),
              spent: f.spent,
              role: f.role,
            })),
            rain,
          }
        : {}),
    }
  }
  // A passive opening measures the available reading time, independent of
  // how well a spell policy plays. Timing starts when combat becomes live.
  function observeOpening(wave, seed = 1, variant = 0) {
    start(wave, variant, seed)
    recentLines.clear()
    const result = {
      wave,
      name: stages[level].name,
      visible: foes.filter((f) => f.x <= 1450).length,
    }
    for (let i = 1; i <= 1800; i++) {
      tick(1 / 60)
      updateHeckles()
      const at = +(i / 60).toFixed(2)
      if (orb) result.orb ??= at
      if (rushNode) result.rush ??= at
      if (heckle && !result.line) {
        result.line = heckle.line
        result.speaker = heckle.speaker.role || 'imp'
        result.taunt = at
      }
      if (life < 5) {
        result.hit = at
        break
      }
    }
    recentLines.clear()
    return result
  }
  function checkStrikes(hz, pattern = 0) {
    start(1, 0, 1)
    grooveIndex = pattern
    const expected = grooves[pattern]
    const target = foes[0],
      contacts = []
    foes = [target]
    input.value = 'throw big stone'
    cast()
    for (let i = 0; i < hz * 2 && phase === 'playing'; i++) {
      tick(1 / hz)
      if ((target.flurry?.index ?? (kills ? expected - 1 : -1)) === contacts.length)
        contacts.push({
          beat: beatAt(musicTime),
          time: musicTime,
          x: target.x,
          y: target.y,
          hp: target.hp,
          kills,
          phase,
        })
    }
    return { contacts, phase, kills, expected }
  }
  function checkIntro(text) {
    start(1, 0, 1)
    phase = 'ready'
    begin()
    if (text) {
      input.value = text
      cast()
    }
    const early = casts
    for (let i = 0; i < 180; i++) tick(1 / 60)
    return { early, phase, casts, kills, front: foes[0].x }
  }
  function checkTransition(wave, x, hz, pickup) {
    start(wave, 0, 1)
    if (pickup) {
      input.value = pickup
      cast()
    }
    if (progress.plant?.printing) shutdown(progress.plant, true)
    // Exercise the final kill, after any sequential entrances.
    foes = [progress.reserve.pop() ?? foes[0]]
    progress.reserve = []
    Object.assign(foes[0], { x, hp: 1, act: 3, waiting: false, guard: false, rushed: true })
    input.value = 'spark'
    cast()
    let frames = 0
    while (level === wave - 1 && frames < 7 * hz) {
      tick(1 / hz)
      draw()
      frames++
    }
    return {
      phase,
      wave: level + 1,
      depart,
      frames,
      music: song.file,
      held: graph.select('held')[0]?.noun,
    }
  }
  // Capture the object graph together: wards, projectiles and material nodes
  // may refer to the same foe. Cloning the fields separately breaks targeting.
  function snapshot() {
    const knownCombos = [...journal]
    return {
      rng,
      graph,
      foes,
      shots,
      orb,
      orbTimer,
      ward,
      rushNode,
      frozenNode,
      field,
      weatherClock,
      progress,
      knownCombos,
      musicTime,
      grooveIndex,
      accents,
      moisture,
      rain,
      crystalWard,
      phase,
      chain,
      lastVerb,
      kills,
      casts,
      life,
      streak,
      freeze,
      time,
      level,
      queued,
      transition,
      camera,
      distance,
      zoom,
      beat,
    }
  }
  function restore(state) {
    let knownCombos
    ;({
      rng,
      graph,
      foes,
      shots,
      orb,
      orbTimer,
      ward,
      rushNode,
      frozenNode,
      field,
      weatherClock,
      progress,
      knownCombos,
      musicTime,
      grooveIndex,
      accents,
      moisture,
      rain,
      crystalWard,
      phase,
      chain,
      lastVerb,
      kills,
      casts,
      life,
      streak,
      freeze,
      time,
      level,
      queued,
      transition,
      camera,
      distance,
      zoom,
      beat,
    } = structuredClone(state))
    Object.setPrototypeOf(graph, SpellGraph.prototype)
    departures.length = 0
    effects.length = dead.length = 0
    journal.clear()
    for (const [name, recipe] of knownCombos) journal.set(name, recipe)
    learned.clear()
    input.value = ''
  }
  function root(wave, variant, seed) {
    start(wave, variant, seed)
    return {
      state: snapshot(),
      frames: 0,
      keys: 0,
      spent: 0,
      low: life,
      path: [],
      initial: remainingHp(),
      enemies: foes.length + progress.reserve.length,
    }
  }
  const short = new Map()
  for (const [word, key] of canonical)
    if (!short.has(key) || word.length < short.get(key).length) short.set(key, word)
  function compactPhrase(text) {
    return text
      .split(' ')
      .map((word) => short.get(word) || word)
      .join(' ')
  }
  function actions() {
    const texts = new Set()
    const choices = graph.choices()
    for (const [text, action] of choices) {
      if (text !== action.phrase && text.length >= action.phrase.length) continue
      // Modifier order has no effect on travel time or damage.
      if (text.includes('burning big')) continue
      texts.add(text)
      const compact = compactPhrase(text)
      const normalized = graph.normalize(text)
      if (normalized === graph.normalize(compact)) texts.add(compact)
      const [first] = text.split(' ')
      if (normalized === graph.normalize(first)) texts.add(first)
      if (first === 'call') texts.add(text.replace('call ', 'summon '))
      if (action.verb === 'throw' && !action.mods.length) {
        for (const verb of ['yeet', 'toss', 'lob', 'hurl'])
          texts.add(verb + ' ' + action.target.noun)
        if (ward && action.target.noun === 'stone') texts.add(text + ' at shield')
      }
    }
    for (const f of foes)
      if (f.x <= 1450 && f.role) {
        const role = f.role === 'hex' ? 'caster' : f.role
        texts.add('zap at ' + role)
        if (f.boss && !f.guard) {
          texts.add('zap heart')
          texts.add('lob rock at heart')
        }
        if (choices.has('throw stone')) texts.add('yeet rock at ' + role)
      }
    return texts
  }
  function expand(node, wpm) {
    restore(node.state)
    const groups = new Map(),
      available = actions()
    for (const text of available) {
      const frames = Math.ceil(((text.length + 1) * 720) / wpm)
      if (!groups.has(frames)) groups.set(frames, [])
      groups.get(frames).push(text)
    }
    // Commands of the same typing duration share the entire pre-cast timeline.
    // Advance a single clock and fork only at Enter presses.
    const children = []
    let elapsed = 0,
      low = node.low,
      ticks = 0
    for (const duration of [...groups.keys()].sort((a, b) => a - b)) {
      while (elapsed < duration && life && phase === 'playing') {
        tick(1 / 60)
        ticks++
        elapsed++
        low = Math.min(low, life)
      }
      if (!life || phase !== 'playing') break
      const before = snapshot()
      const prior = node.path.length ? null : actions()
      const pool = countResources(),
        wet = rain
      for (const text of groups.get(duration)) {
        restore(before)
        // Do not reward a typo or stale target as an intentional move.
        if (!graph.resolve(text)) continue
        input.value = text
        cast()
        if (casts === before.casts) continue
        const child = {
          state: snapshot(),
          frames: node.frames + duration,
          low,
          keys: node.keys + text.length + 1,
          path: [...node.path, text],
          spent: node.spent + Math.max(0, pool - countResources()) + Number(wet && !rain),
          initial: node.initial,
          enemies: node.enemies,
        }
        if (!node.path.length) {
          const unlocked = new Map()
          for (const next of actions()) {
            if (prior.has(next)) continue
            const intent = graph.resolve(next)?.phrase
            if (intent && next.length < (unlocked.get(intent)?.length ?? Infinity))
              unlocked.set(intent, next)
          }
          child.unlocks = [...unlocked.values()]
        }
        // Look ahead through impact for scoring only. Next input still starts
        // immediately, from the unadvanced snapshot, with shots in flight.
        restore(child.state)
        for (
          let i = 0;
          i < 90 &&
          life &&
          foes.length &&
          (shots.length || foes.some((f) => f.reversed || f.flurry));
          i++
        ) {
          tick(1 / 60)
          ticks++
        }
        child.damage = node.initial - remainingHp()
        child.kills = kills
        child.win = cleared()
        child.life = life
        children.push(child)
      }
      restore(before)
    }
    return { children, ticks }
  }
  return {
    run,
    candidates,
    // Use real parser resolution with only persistent targets and incoming
    // hazards available. Sampling both contexts catches dual-use verbs.
    renewable(words) {
      const scene = new SpellGraph()
      scene.add('enemy', 0)
      scene.add('orb', 600)
      scene.add('rush', 900)
      return words.filter((word) => scene.resolve(word))
    },
    assets: [
      ...Object.values(images).map((image) => image.src),
      ...musicLibrary.map((track) => 'art/' + track.file + '.mp3'),
    ],
    patternCount: grooves.length,
    checkStrikes,
    checkIntro,
    observeOpening,
    checkTransition,
    inspect(node, words = []) {
      restore(node.state)
      return {
        recognized: words.filter((word) => graph.recognizesWord(word)),
        commands: [...graph.choices().keys()],
        hints: sceneClues().flatMap((key) => clues[key]),
      }
    },
    waveCount: waves.length,
    stages: structuredClone(stages),
    root,
    expand,
  }
}
module.exports = { createSimulator }
