// Load the browser scripts in the same order as index.html. Keep the actual
// parser, cast, enemy AI, physics, hit-stop, weather and wave completion logic.
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const root = join(__dirname, '..')
const source = (file) => readFileSync(join(root, file), 'utf8')
function createSimulator() {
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
  const context = vm.createContext({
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
  for (const [, file] of source('index.html').matchAll(/<script src="([^"]+)"/g))
    vm.runInContext(source(file.split('?')[0]), context, { filename: file })
  return vm.runInContext('(' + driver.toString() + ')()', context)
}

function driver() {
  // Mute presentation only. The real impact() still sets the freeze timer.
  refresh = tell = note = burst = float = () => {}
  modal = (kind) => {
    mode = kind
  }
  function start(wave, variant, seed) {
    let state = seed >>> 0
    Math.random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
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
      [8, ['take berry']],
      [9, ['take bell']],
      [10, ['take flute']],
      [3, ['steal fire']],
      [4, ['harvest spores', 'grow seeds']],
      [5, ['break shell', 'spark crystal']],
    ]) {
      start(w, 0, 1)
      for (const action of actions) {
        input.value = action
        cast()
        collect()
      }
    }
    start(2, 0, 1)
    for (let i = 0; i < 20 && life; i++) {
      for (let j = 0; j < 15 && life; j++) tick(1 / 60)
      collect()
    }
    // Try concise synonyms as well. Shorter phrases have a real timing benefit.
    const short = new Map()
    for (const [word, key] of canonical)
      if (!short.has(key) || word.length < short.get(key).length) short.set(key, word)
    for (const text of [...phrases]) {
      const compact = text
        .split(' ')
        .map((w) => short.get(w) || w)
        .join(' ')
      if (graph.normalize(text) === graph.normalize(compact)) phrases.add(compact)
      const first = text.split(' ')[0]
      if (graph.normalize(text) === graph.normalize(first)) phrases.add(first)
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
    [...graph.nodes.values()].filter((o) => props.has(o.noun) && o.noun !== 'ash').length
  function run(
    loop,
    {
      wave = 1,
      variant = 0,
      seed = 1,
      wpm = 60,
      seconds = wave === waves.length ? 70 : 32,
      hz = 60,
      trace = false,
      guard = false,
      bankAt = 4,
    } = {}
  ) {
    start(wave, variant, seed)
    let frames = 0,
      index = 0,
      misses = 0,
      events = [],
      low = life,
      keys = 0,
      spent = 0
    const initial = foes.reduce((s, f) => s + f.hp, 0)
    const active = () => life > 0 && phase !== 'walking' && phase !== 'won' && frames < seconds * hz
    while (active()) {
      // React only to a currently visible ward. Pay the full typing time.
      const text = guard && ward ? 'break shield' : loop[index++ % loop.length]
      // One keystroke for Enter. Start from the first active combat frame.
      const duration = Math.ceil(((text.length + 1) * 12 * hz) / wpm)
      for (let i = 0; i < duration && active(); i++) {
        tick(1 / hz)
        frames++
        low = Math.min(low, life)
      }
      if (!active()) break
      const before = casts,
        resources = countResources(),
        wet = rain
      keys += text.length + 1
      input.value = text
      cast(streak >= bankAt)
      if (before === casts) misses++
      else spent += Math.max(0, resources - countResources()) + Number(wet && !rain)
      if (trace)
        events.push({
          at: +(frames / hz).toFixed(2),
          text,
          accepted: before !== casts,
          life,
          kills,
          streak,
          bonus: shots.at(-1)?.bonus || 0,
        })
    }
    const hp = foes.reduce((s, f) => s + f.hp, 0)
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
      win: !foes.length,
      life,
      low,
      kills,
      casts,
      misses,
      remainingWards: foes.filter((f) => f.guard).length,
      damage: initial - hp,
      seconds: +(frames / hz).toFixed(2),
      ...(trace
        ? {
            events,
            held: graph.select('held')[0]?.noun,
            combos: [...journal.keys()],
            foes: foes.map((f) => ({
              act: f.act,
              eclipse: f.eclipse,
              hp: f.hp,
              guard: f.guard,
              spent: f.spent,
              role: f.role,
            })),
            rain,
          }
        : {}),
    }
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
        contacts.push({ time: musicTime, x: target.x, y: target.y, hp: target.hp, kills, phase })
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
    foes = foes.slice(0, 1)
    Object.assign(foes[0], { x, hp: 1, guard: false, rushed: true })
    input.value = 'spark'
    cast()
    let frames = 0
    while (level === wave - 1 && frames < 4 * hz) {
      tick(1 / hz)
      draw()
      frames++
    }
    return { phase, wave: level + 1, depart, frames, held: graph.select('held')[0]?.noun }
  }
  // Capture the object graph together: wards, projectiles and material nodes
  // may refer to the same foe. Cloning the fields separately breaks targeting.
  function snapshot() {
    return {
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
      queuedSpend,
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
    ;({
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
      queuedSpend,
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
      initial: foes.reduce((sum, f) => sum + f.hp, 0),
      enemies: foes.length,
    }
  }
  const short = new Map()
  for (const [word, key] of canonical)
    if (!short.has(key) || word.length < short.get(key).length) short.set(key, word)
  function actions() {
    const texts = new Set()
    const choices = graph.choices()
    for (const [text, action] of choices) {
      if (text !== action.phrase && text.length >= action.phrase.length) continue
      // Modifier order has no effect on travel time or damage.
      if (text.includes('burning big')) continue
      texts.add(text)
      const compact = text
        .split(' ')
        .map((w) => short.get(w) || w)
        .join(' ')
      if (graph.normalize(text) === graph.normalize(compact)) texts.add(compact)
      const [first] = text.split(' ')
      if (graph.normalize(text) === graph.normalize(first)) texts.add(first)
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
    return [...texts]
  }
  function expand(node, wpm) {
    restore(node.state)
    const groups = new Map(),
      available = new Set(actions())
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
      while (elapsed < duration && life && phase !== 'walking' && phase !== 'won') {
        tick(1 / 60)
        ticks++
        elapsed++
        low = Math.min(low, life)
      }
      if (!life || phase === 'walking' || phase === 'won') break
      const before = snapshot()
      const prior = node.path.length ? null : new Set(actions())
      const pool = countResources(),
        wet = rain
      for (const text of groups.get(duration)) {
        restore(before)
        // Do not reward a typo or stale target as an intentional move.
        if (!graph.resolve(text)) continue
        input.value = text
        cast(streak >= 4)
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
        child.damage = node.initial - foes.reduce((sum, f) => sum + f.hp, 0)
        child.kills = kills
        child.win = !foes.length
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
    assets: [
      ...Object.values(images).map((image) => image.src),
      ...soundtrack.map((track) => 'art/' + track.file + '.mp3'),
    ],
    patternCount: grooves.length,
    checkStrikes,
    checkIntro,
    checkTransition,
    waveCount: waves.length,
    root,
    expand,
  }
}
module.exports = { createSimulator }
