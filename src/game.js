const $ = (id) => document.getElementById(id)
const input = $('words'),
  panel = $('panel')
const images = {}
for (const key of [
  'oak',
  'factory',
  'robots',
  'realms',
  'eclipse',
  'visitors',
  'bestiary',
  'dusk',
  'wood',
  'stone',
  'mage-sheet',
  'fire',
  'barrel',
  'imp-sheet',
  'elder-sheet',
]) {
  // The drawing code touches only the sheets visible in this room.
  let img
  Object.defineProperty(images, key, {
    enumerable: true,
    get() {
      if (!img) {
        img = new Image()
        const file = key === 'mage-sheet' ? 'art/conductor.png' : 'art/' + key + '.webp'
        img.src = window.thornAssets?.[file] || file
      }
      return img
    },
  })
}
function prepareScene(stage) {
  if (!stage) return
  const scene =
    stage.world === 2
      ? 'factory'
      : stage.realm === 3
        ? 'eclipse'
        : stage.realm != null
          ? 'realms'
          : stage === stages[stageIndex.mooncap - 1]
            ? 'dusk'
            : null
  if (scene) void images[scene]
  for (const [, , , role] of stage.pack) {
    const sheet =
      role === 'elder'
        ? 'elder-sheet'
        : role === 'oak'
          ? 'oak'
          : machineSize[role]
            ? 'robots'
            : visitors[role]
              ? 'visitors'
              : species[role]
                ? 'bestiary'
                : 'imp-sheet'
    void images[sheet]
  }
}
onresize = () => {
  resize()
  if (panel.open) draw()
}
resize()
let audio,
  muted = false,
  musicEnabled = true
const track = $('track')
track.volume = 0.22
if (window.Audio) {
  configureTrack()
  track.onended = continuePlaylist
}
function syncMusic() {
  if (muted || panel.open) stopFill()
  if (!window.Audio) return
  if (muted || !musicEnabled || panel.open || phase === 'ready') {
    track.pause()
    return
  }
  if (track.ended && !track.loop) return continuePlaylist()
  if (track.paused && track.duration && Math.abs(track.currentTime - musicTime) > 0.1)
    track.currentTime = musicTime % track.duration
  if (track.paused)
    track.play().catch((error) => {
      if (error.name !== 'AbortError') console.warn('Music unavailable', error)
    })
}
$('music').onclick = () => {
  musicEnabled = !musicEnabled
  $('music').classList.toggle('off', !musicEnabled)
  $('music').setAttribute('aria-pressed', String(musicEnabled))
  syncMusic()
  input.focus()
}
function note(freq, duration = 0.12, volume = 0.05, end = freq, delay = 0) {
  if (muted || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  const tone = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime + delay
  tone.frequency.setValueAtTime(freq, t)
  tone.frequency.exponentialRampToValueAtTime(end, t + duration)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  tone.connect(gain).connect(audio.destination)
  tone.start(t)
  tone.stop(t + duration)
}
function chime() {
  ;[392, 494, 587, 784].forEach((n, i) => note(n, 0.6, 0.07, n, i * 0.1))
}
const typing = new TypingSpeed()
let bestStreak = 0
let graph, level, life, streak, casts, kills, phase, transition, foes, shots, dust, labels
let time = 0,
  shake = 0,
  hurt = 0,
  castFlash = 0,
  noticeTimer,
  mode
let runNumber = -1,
  distance = 0,
  orb,
  orbTimer,
  beat,
  ward,
  chain,
  lastVerb
function setSpellCurtain(closed) {
  input.readOnly = closed || !!spectator
  input.classList.toggle('curtained', closed)
}
function makeFoe([x, hp, speed, role]) {
  return {
    x,
    hp,
    max: hp,
    speed,
    role,
    boss: role === 'elder',
    ...(role === 'king' ? { rotor: true, dynamo: true } : {}),
    act: 1,
    guard: role === 'guard' || role === 'elder' || catalog.matches(role, 'warded'),
    y:
      role === 'drone'
        ? -115
        : role === 'moth'
          ? -123
          : role === 'ghost'
            ? -55
            : role === 'griffin'
              ? -96
              : 0,
    pulse: 3,
    root: 0,
    vy: 0,
    recoil: 0,
    stride: 0,
    cast: 0,
    flash: 0,
    slow: 0,
    wet: 0,
    windup: 0,
    dash: false,
  }
}
function loadWave(cargo = null) {
  if (window.Audio) {
    prepareScene(stages[level])
    if (phase !== 'ready') prepareScene(stages[level + 1])
  }
  spectator?.reset()
  startMeasure()
  resetHeckles()
  progress.remark = progress.aside = null
  progress.mistakes = progress.zaps = 0
  entryCargo = cargo
  departures = []
  stopFill()
  accents = []
  cueSong(stages[level].world || 1, stages[level].id)
  waveKills = kills
  waveCasts = casts
  crystalWard = false
  graph = new SpellGraph()
  const wasFactory = !!progress.plant
  installMachinery(stages[level])
  beginScene(wasFactory !== !!progress.plant || level === 0)
  if (cargo) graph.add(cargo.noun, 95, { ...cargo, held: true, lift: 110 })
  activeClue = ''
  for (const [noun, x] of clearings[level]) graph.add(noun, x)
  hop = null
  camera = 0
  distance = spacing * level
  progress.finale = null
  setSpellCurtain(false)
  dead = []
  dust = []
  labels = []
  effects.length = 0
  foes = waves[level].map(makeFoe)
  if (stages[level].windup) foes[0].windupLength = stages[level].windup
  const king = foes.find((f) => f.role === 'king')
  if (king)
    for (const part of ['rotor', 'coolant', 'dynamo']) graph.add(part, king.x, { owner: king })
  // Keep the next soloist outside combat, including area hits and targeting.
  progress.reserve = stages[level].sequential ? foes.splice(1) : []
  if (progress.reserve.length) foes[0].silent = true
  orb = null
  orbTimer = stages[level].orbDelay ?? 2.5
  ward = null
  chain = 0
  lastVerb = ''
  // Preserve the teaching sequence on retries. Vary later reinforcement timing.
  if (runNumber > 0 && !stages[level].quiet)
    for (const f of foes.slice(2)) f.x += Math.random() * 240 - 120
  prepareOpening(stages[level])
  rain = false
  moisture = progress.plant ? 0 : 1
  frozenNode = rushNode = field = null
  weatherClock = 0
  if (!progress.plant) setWeather(!!stages[level].wet)
  syncWard()
  syncParts()
  graph.add('enemy', 0)
  furthest = Math.max(furthest, level)
  $('place').textContent = stages[level].name
  $('wave').textContent =
    (stages[level].world === 2 ? 'WORLD II  ·  ' : '') +
    'WAVE ' +
    String(level + 1).padStart(2, '0') +
    ' / ' +
    String(waves.length).padStart(2, '0')
  shots = []
  refresh()
}
let unlimitedHearts = false
function reset() {
  progress = newRun()
  unlimitedHearts = false
  typing.reset()
  bestStreak = 0
  grooveIndex = 0
  musicTime = track.currentTime = 0
  shown.clear()
  activeClue = ''
  runNumber++
  zoom = 1
  heroKick = 0
  distance = beat = 0
  life = 5
  queued = false
  effects.length = 0
  freeze = 0
  streak = casts = kills = level = transition = 0
  phase = 'ready'
  dust = []
  labels = []
  input.value = ''
  shake = castFlash = hurt = 0
  tell('')
  loadWave()
  $('opening').hidden = false
  $('play').focus()
}
function begin() {
  if (phase !== 'ready') return
  $('opening').hidden = true
  const destination = window.location && new URLSearchParams(window.location.search).get('wave')
  const practice = Object.hasOwn(stageIndex, destination)
    ? stageIndex[destination] + 1
    : Number(destination)
  if (Number.isInteger(practice) && practice > 1 && practice <= waves.length) {
    level = practice - 1
    phase = 'playing'
    zoom = 1
    loadWave()
    tell(stages[level].name)
  } else {
    phase = 'intro'
    prepareScene(stages[1])
  }
  if (stages[level].world !== 2) rotateOpener()
  transition = 0
  musicTime = track.currentTime = 0
  input.focus()
  syncMusic()
  refresh()
}
function tell(msg) {
  clearTimeout(noticeTimer)
  $('notice').textContent = msg
  noticeTimer = setTimeout(() => ($('notice').textContent = ''), 1900)
}
let selected = new Set(),
  discoveries = new Set(),
  queued = false
function showTyping() {
  $('wpm').textContent = typing.live + ' WPM'
  $('streak').textContent = streak + ' CLEAN'
  $('mana').classList.toggle('ready', progress.mana > 0)
  $('mana').textContent =
    'Typo Mana  ' +
    '◆'.repeat(progress.mana) +
    '◇'.repeat(manaCap - progress.mana) +
    (progress.mana === manaCap
      ? '  ·  Full'
      : '  ·  ' + (manaEvery - (streak % manaEvery)) + ' clean to refill')
}
function refresh() {
  const status = $('weather')
  if (progress.plant) {
    const ready = progress.plant.controls.filter((name) => graph.index.get(name)?.size).length
    status.textContent = ready
      ? '◆  ' + ready + (ready === 1 ? ' control ready' : ' controls ready')
      : '—  Controls spent'
    const p = progress.plant
    if (p.printing)
      status.textContent = graph.select('cable').length
        ? '◆  Assembly shielded'
        : '◇  Hatch exposed'
    else if (stages[level].id === 'crown') {
      const systems = graph.select('rotor').length + graph.select('dynamo').length
      status.textContent = systems ? '⚙  ' + systems + ' / 2 systems online' : '⚙  Armor offline'
    } else if (p.armed) status.textContent = '⚡  Press armed'
    else if (p.pressurized) status.textContent = '◆  Double pressure'
    else if (p.shared && ready) status.textContent = '◆  One fuse · two branches'
    else if (stages[level].floors) status.textContent = '▲  Floor ' + (p.floor + 1) + ' / 3'
    else if (stages[level].salvage && !ready)
      status.textContent = '⚙  ' + graph.select('wreck').length + ' salvaged'
    status.title = 'A diamond marks a ready control. A dash means spent.'
  } else {
    status.title = 'One storm per clearing'
    status.textContent = gusting()
      ? '➵  Tailwind'
      : rain
        ? '☂  Raining'
        : moisture
          ? '☁  Storm ready'
          : '☀  Dry'
  }
  $('life').classList.toggle('unlimited', unlimitedHearts)
  $('life').innerHTML = Array.from(
    { length: 5 },
    (_, i) =>
      '<svg viewBox="0 0 26 24"><path stroke="#ffca99" stroke-width="1.2" fill="' +
      (life > i ? '#fb5059' : '#19252c') +
      '" d="M13 22L3 12C-4 3 7 -3 13 5C19 -3 30 3 23 12Z"/><path d="M5 8Q5 5 9 5" stroke="white"/></svg>'
  ).join('')
  showTyping()
  return refreshInput()
}
// Each keystroke changes targeting and ink, never the heart SVGs or factory status.
function refreshInput(event) {
  const prefix = graph.normalize(input.value.trim()).split(' at ')[0]
  selected.clear()
  if (prefix) {
    const choices = graph.choices()
    const exact = choices.get(prefix)
    for (const [phrase, action] of choices) {
      if (exact ? action !== exact : !phrase.startsWith(prefix)) continue
      if (action.target) selected.add(action.target)
      if (action.source) selected.add(action.source)
    }
    if (progress.plant?.printing && input.value.includes(' at ')) {
      const attack = graph.resolve(input.value)
      if (attack?.verb === 'sabotage' || attack?.verb === 'shutdown')
        selected.add(graph.select('assembly')[0])
    }
    // Wait for a specific match before framing multiple unrelated machines.
    if (progress.plant && !exact && selected.size > 1) selected.clear()
  }
  updateClue()
  return syncInk(event)
}
function journalPage() {
  const notes = [...journal]
    .reverse()
    .map(
      ([name, recipe]) =>
        '<article><strong>' + name + '</strong><span>' + recipe + '</span></article>'
    )
    .join('')
  const entries = [
    { name: 'Ember Moth', tip: 'Its wings burn until they get wet. The flame can change hands.' },
    {
      name: 'Mooncap',
      tip: 'Green spores heal wounded allies. Pick them first and decide what to do with the seeds.',
    },
    { name: 'Glassback', tip: 'A crystal shell softens hits. The broken pieces hold a charge.' },
  ]
  const seen = entries.slice(0, Math.max(0, furthest - stageIndex.ember + 1))
  if (furthest >= stageIndex.gate)
    seen.unshift({
      name: 'Old Timber',
      tip: 'He follows the shield bearer. Type his words back to silence him.',
    })
  if (furthest >= stageIndex.hollow)
    seen.push({
      name: 'Crystal Mole',
      tip: 'Give a hungry digger a berry and it will undermine nearby wards.',
    })
  if (furthest >= stageIndex.bells)
    seen.push({
      name: 'Cloud Griffin',
      tip: 'The bell calls the flock home. Feed one instead to earn a ward.',
    })
  if (furthest >= stageIndex.recital)
    seen.push({
      name: 'Ghost Violinist',
      tip: 'Pick up a flute and play along. Time the duet to catch a curse.',
    })
  if (furthest >= stageIndex.elder)
    seen.push({
      name: 'Thorn Elder',
      tip: 'Three movements, three wards. Ring a bell during the countdown to turn the eclipse against its master.',
    })
  if (furthest >= stageIndex.ironworks)
    seen.push({
      name: 'Ironworks',
      tip: 'A lit diamond marks a usable control. A dash means it is spent. Reverse the conveyor or jam its gears once per drive. Vent steam to ground drones. Drop the piston on a tight group to strip armor. The crane gathers metal, the fan turns drone shots around and the coil conducts through wet machines. Steam stops drones casting. Take a battery to drain it for a ward or overload it around wet machinery.',
    })
  for (const [id, name, tip] of [
    [
      'pressure',
      'Hydraulics',
      'Closing a valve doubles the force of a connected press. Venting spends the same steam.',
    ],
    [
      'split',
      'Shared power',
      'Follow the cables. A single fuse can power either branch. A powered press waits for a grounded target.',
    ],
    [
      'yard',
      'Salvage',
      'A fallen machine in a scrapyard leaves a gear. Weld the wreckage into a ward or throw it.',
    ],
    [
      'pirate',
      'Pirate Radio',
      'Hack the signal to recruit a machine. Each light above it is one shot.',
    ],
    [
      'assembly',
      'Production',
      'A cable powers the hatch shield. Cut the feed, then destroy the printer. A loaded crane punches through both.',
    ],
    ['dock', 'Loading Dock', 'The crane carries its load to the far end of the rail.'],
  ])
    if (furthest >= stageIndex[id]) seen.push({ name, tip })
  if (furthest >= stageIndex.crown)
    seen.push({
      name: 'Clockwork King',
      tip: 'The gears drive his legs. Crush them or jam the rotor after stripping the ward. Steam or coolant lets a current short the dynamo. Each live system protects part of his armor.',
    })
  const guide = seen
    .map((e) => '<article><strong>' + e.name + '</strong><span>' + e.tip + '</span></article>')
    .join('')
  const leads =
    phase === 'playing' || phase === 'ready'
      ? sceneClues().filter(
          (key) =>
            [
              'cap',
              'moth',
              'snail',
              'seeds',
              'crystal',
              'charged',
              'vines',
              'stolen',
              'ice',
              'blaze',
              'grown',
            ].includes(key) && !learned.has(key)
        )
      : []
  const lead = leads.length
    ? '<div class="research">✦ &nbsp; ' + clueText(clues[leads[0]].at(-1)) + '</div>'
    : ''
  return (
    lead +
    legacyList() +
    perkList() +
    '<h3>Combo journal · ' +
    journal.size +
    '</h3>' +
    (notes || '<p>Combine spells to reveal a new entry.</p>') +
    (guide
      ? '<details><summary>Field notes · ' + seen.length + '</summary>' + guide + '</details>'
      : '')
  )
}
function modal(kind) {
  mode = kind
  if (kind === 'book' && phase === 'playing') {
    progress.books = (progress.books || 0) + 1
    if (progress.books % 3 === 0) reactTo('book')
  }
  const book = kind === 'book',
    ended = ['won', 'lost'].includes(kind)
  panel.querySelector('h1').textContent = {
    book: 'Spellbook',
    pause: 'Paused',
    won: 'The path is clear',
    lost: 'The forest claims you',
  }[kind]
  panel.querySelector('section').innerHTML = book
    ? journalPage() +
      '<p>Pair a verb with something you see. Press Enter to cast. Use adjectives to combine effects. Press ? for clues about the current scene.</p><details><summary>Show vocabulary and combat tips</summary><p style="color:#ffda8b">throw · burn · grow · break · blast · scatter · shatter · reflect · absorb · pour · freeze · call · clear · lightning</p><p>Take one object into the next scene. Picking up another swaps them. Drop sets it down. Try eating fruit or feeding it to a creature. Taking and dropping leave your clean streak unchanged.</p><p>Quick throws aim at the nearest foe. Add “at” and a target to aim past it. Try closest, farthest, shield, caster or elder. Heavy stones and scrap break wards. Shattering a ward staggers its owner. Freeze enemies in rain to make them brittle. Shards hit nearby foes. Red flashes signal a rush. Shoot incoming objects out of the air, reflect them or catch them. Shoot alone prioritizes incoming danger. Push interrupts a rush without damage. Nearby enemies resist another push for five seconds. Wind still spreads burning fuel. Reverse a rush to knock down the charger and crack a ward behind it. Reflected shots hit only the sender. Wards block them. Gold chevrons mean the pack is ready to bat your next throw back. Switch actions to break their stance or turn the return into a counter. Changing verbs builds power.</p><p>Each forest clearing holds one storm, including natural rain. Lightning, freezing, clearing the sky or waiting eight seconds spends it. Wet foes conduct it and antlers draw it. Wards ground it. Direct fire consumes its flame. Lit oil barrels explode after six beats. Oil splashes the target and close neighbors. It repels rain and lets fire bypass wards. Wind spreads flames. Wet targets take only one fire damage and the steam interrupts a rush. Rain feeds vines. Wet ash sticks. Growing an object slows the pack.</p><p>Basic shots share two charges. Each takes six seconds to refill. Intercepting projectiles and charging crystals are free. Try <strong>push</strong> to buy time.</p><p>Every three clean casts restore one Typo Mana, up to two. A small, unambiguous spelling mistake automatically spends one to cast the corrected spell. Corrections and unknown spells reset your streak. Taking, dropping and plain pushes do not charge mana. WPM counts five typed characters per word over the last 15 seconds of play.</p></details><h3>Discovered spells</h3>' +
      (Array.from(discoveries, (s) => {
        const action = graph.resolve(s)
        return (
          '<article><strong>' +
          s +
          '</strong><span>' +
          (action && (!action.aim || selectFoe(foes, action.aim)) ? 'Ready' : 'Unavailable') +
          '</span></article>'
        )
      }).join('') || 'Your first discovery awaits.')
    : (ended ? '<p>' + journal.size + ' combos discovered</p>' : '') +
      '<p>Wave ' +
      (level + 1) +
      ' of ' +
      waves.length +
      ' &nbsp; ✦ &nbsp; ' +
      kills +
      ' defeated &nbsp; ✦ &nbsp; ' +
      casts +
      ' spells</p><p>' +
      typing.average +
      ' WPM average &nbsp; ✦ &nbsp; ' +
      bestStreak +
      ' best clean streak</p>'
  $('retry').hidden = kind !== 'lost' || level === 0
  $('resume').textContent = ended ? 'Play again ↵' : 'Resume ↵'
  panel.showModal()
  syncMusic()
  panel.querySelector('section').scrollTop = 0
}
function resume() {
  panel.close()
  if (['won', 'lost'].includes(mode)) {
    reset()
    begin()
  }
  syncMusic()
  input.focus()
}
$('retry').onclick = () => {
  panel.close()
  life = 5
  streak = 0
  progress.mana = 1
  freeze = transition = 0
  queued = false
  input.value = ''
  phase = 'playing'
  zoom = 1
  kills = waveKills
  casts = waveCasts
  shown.clear()
  tell('')
  loadWave(entryCargo)
  reactTo('retry')
  syncMusic()
  input.focus()
}
$('play').onclick = begin
$('resume').onclick = resume
panel.oncancel = (e) => {
  e.preventDefault()
  resume()
}
$('hold').onclick = () => modal('pause')
$('hint').onclick = moreClues
$('guide').onclick = () => modal('book')
$('sound').onclick = () => {
  muted = !muted
  syncMusic()
  $('sound').classList.toggle('off', muted)
  note(660)
  input.focus()
}
$('enter').onclick = (e) => {
  submitSpell()
  input.focus()
}
canvas.onclick = () => (phase === 'ready' ? $('play').focus() : input.focus())
input.oninput = (e) => {
  typing.insert(e)
  if (!progress.fast && typing.total >= 30 && typing.live >= 110) {
    progress.fast = true
    reactTo('fast')
  }
  queued = false
  $('wpm').textContent = typing.live + ' WPM'
  const recognized = refreshInput(e)
  if (!recognized) note([392, 494, 587, 659, 784, 880][input.value.length % 6], 0.15, 0.023)
  burst(228, -149, 5, '#9bffff', 70)
}
window.onkeydown = (e) => {
  if (phase === 'curtain' && !panel.open && e.key !== 'Escape') return
  if (phase === 'won' && !panel.open) return
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if ($('intermission').open) return intermissionKey(e)
  if (phase === 'ready') {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) begin()
    }
    return
  }
  if (e.key === '?') {
    e.preventDefault()
    if (!e.repeat) moreClues()
    return
  }
  if (e.key === 'Tab' || e.key === 'Escape' || e.key === 'Enter') {
    e.preventDefault()
    if (e.repeat) return
    if (panel.open) resume()
    else if (e.key === 'Enter') {
      if (!spectator) submitSpell()
    } else modal(e.key === 'Tab' ? 'book' : 'pause')
  } else if (!panel.open) input.focus()
}
window.onblur = () => {
  if (!panel.open && ['intro', 'playing'].includes(phase)) modal('pause')
}
function burst(x, y, n, color, power = 240) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2,
      v = Math.random() * power
    dust.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 60,
      color,
      ttl: 0.23 + Math.random() * 0.55,
      r: 1 + Math.random() * 5,
    })
  }
}
function float(x, y, text, color = '#ffedaf') {
  labels.push({ x, y, text, color, ttl: 1 })
}
// Only human input can invoke these. Keep testing commands out of spell
// discovery, typo recovery, streak rewards and simulator replays.
function submitSpell() {
  if (phase === 'curtain' || phase === 'won' || panel.open) return
  const phrase = input.value.trim().toLowerCase().replace(/\s+/g, ' ')
  if (answerHeckle(phrase)) return
  const wave = phrase.match(/^skip to wave (\d+)$/)
  const boss = phrase === 'skip to next boss'
  const hearts = phrase === 'get unlimited hearts'
  if (!wave && !boss && !hearts) return cast()

  input.value = ''
  queued = false
  selected.clear()
  if (hearts) {
    unlimitedHearts = !unlimitedHearts
    if (unlimitedHearts) {
      life = 5
      reactTo('cheat')
    }
    tell(unlimitedHearts ? '∞  Unlimited hearts' : 'Mortal again')
  } else {
    const next = boss
      ? waves.findIndex(
          (pack, i) => i > level && pack.some((row) => ['elder', 'king'].includes(row[3]))
        )
      : Number(wave[1]) - 1
    if (next < 0 || next >= waves.length) {
      tell(boss ? 'No more bosses ahead' : 'Choose wave 1–' + waves.length)
    } else {
      const cargo = carryData(graph.select('held')[0])
      level = next
      phase = 'playing'
      freeze = transition = shake = hurt = heroKick = castFlash = 0
      zoom = 1
      life = 5
      shown.clear()
      loadWave(cargo)
      tell(stages[level].name)
    }
  }
  refresh()
}
// Charge by resolved action so aliases, explicit targets and typo repairs agree.
const sparkSeconds = 6
function usesSpark(action) {
  return action.verb === 'spark' && action.target?.noun !== 'crystal'
}
function showSparkMeter() {
  const meter = $('sparkMeter')
  const hidden = phase !== 'playing' || progress.sparks >= 2
  if (meter.hidden !== hidden) meter.hidden = hidden
  if (meter.hidden) return
  meter.classList.toggle('empty', progress.sparks < 1)
  meter.style.setProperty('--charge', progress.sparks * 50 + '%')
  const available = String(Math.floor(progress.sparks))
  if (meter.getAttribute('aria-valuenow') !== available)
    meter.setAttribute('aria-valuenow', available)
}
const gold = '#ffe49b',
  cyan = '#75ffff'
function announceCrossing() {
  tell('Wave clear  ·  ' + stages[level + 1].name + ' ahead')
  if (grantPerk(level + 1)) note(659, 0.23, 0.06)
}
function completeForest() {
  phase = 'intermission'
  showIntermission(() => {
    transition = 0
    depart = camera
    zoom = 1
    setSpellCurtain(false)
    phase = 'walking'
    announceCrossing()
  }, !!spectator)
}
let previous = performance.now()
function frame(now) {
  const profile = frameProfile && !document.hidden && !panel.open && !$('intermission').open
  const start = profile && performance.now()
  let simulated, hud
  if ($('intermission').open) {
    advanceMusic((now - previous) / 1000)
    updateTally(now)
  } else if (!panel.open) {
    const elapsed = (now - previous) / 1000
    const speed = typing.live
    if (phase !== 'curtain') typing.advance(elapsed)
    if (speed !== typing.live) $('wpm').textContent = typing.live + ' WPM'
    tick(Math.min(0.05, elapsed))
    if (profile) simulated = performance.now()
    showSparkMeter()
    updateHeckles()
    updateClue()
    if ((phase === 'intro' || phase === 'playing' || phase === 'walking') && !document.hidden)
      checkFrameBudget(now - previous)
    if (profile) hud = performance.now()
    draw()
  }
  const drawn = profile && performance.now()
  spectator?.advance(Math.min(0.05, (now - previous) / 1000))
  if (profile) frameProfile.record(now - previous, start, simulated, hud, drawn, performance.now())
  previous = now
  requestAnimationFrame(frame)
}
spectator?.setup()
reset()
if (window.removeEventListener) {
  moveCamera(0)
  draw()
  window.removeEventListener('error', startupFailure, true)
}
requestAnimationFrame(frame)

// An overlay leaves the caret, selection, IME and accessibility tree native.
// Keep matching spans alive across keystrokes so a space won't replay a note.
function syncInk(event) {
  const ink = $('ink')
  if (!ink.replaceChildren || (!input.value && !ink.firstChild)) return
  const text = input.value
  const parts = text.match(/[a-z]+(?:-[a-z]+)*|[^a-z]+/gi) || []
  const reply = heckle && text.trim() && heckle.line.startsWith(text.trim().toLowerCase())
  const action = !reply && text.trim() && graph.resolve(text)
  const ready =
    !!action &&
    !machineBlock(action) &&
    (!usesSpark(action) || progress.sparks >= 1) &&
    (!action.aim || !!selectFoe(foes, action.aim)) &&
    (action.verb !== 'feed' || !!hungry(action))
  ink.classList.toggle('ready', ready)
  let end = 0,
    hit = false
  for (const [i, part] of parts.entries()) {
    end += part.length
    const word = part.toLowerCase()
    const known =
      !reply &&
      (graph.recognizesWord(word) ||
        (ready && /^[a-z]+$/.test(word) && !['the', 'at', 'an', 'a', 'to', 'my'].includes(word)))
    const old = ink.children[i]
    if (old?.textContent === part && old.classList.contains('known') === known) continue
    const span = document.createElement('span')
    span.textContent = part
    if (old) old.replaceWith(span)
    else ink.append(span)
    if (!known) continue
    span.className = 'known'
    if (event?.inputType !== 'insertText' || event.isComposing || end !== input.selectionStart)
      continue
    hit = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) continue
    span.classList.add('pluck')
    for (let j = 0; j < 8; j++) {
      const spark = document.createElement('i')
      spark.style.left = 8 + j * 12 + '%'
      spark.style.top = j % 2 ? '77%' : '18%'
      spark.style.setProperty('--dx', (j - 3.5) * 3 + 'px')
      spark.style.setProperty('--dy', (j % 2 ? 1 : -1) * (12 + ((j * 7) % 13)) + 'px')
      span.append(spark)
    }
  }
  while (ink.children.length > parts.length) ink.lastChild.remove()
  ink.scrollLeft = input.scrollLeft
  if (hit) {
    note(ready ? 392 : 294, 0.17, 0.041)
    note(ready ? 587 : 440, 0.22, 0.031, ready ? 587 : 440, 0.038)
  }
  return hit
}
input.onscroll = () => {
  $('ink').scrollLeft = input.scrollLeft
}
