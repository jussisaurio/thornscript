const $ = (id) => document.getElementById(id)
const canvas = $('scene'),
  ctx = canvas.getContext('2d'),
  input = $('words'),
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
let H, scale
function resize() {
  if (!innerWidth || !innerHeight) return
  scale =
    (Math.min(devicePixelRatio, 2, Math.sqrt(12000000 / (innerWidth * innerHeight))) * innerWidth) /
    1440
  H = (1440 * innerHeight) / innerWidth
  canvas.width = 1440 * scale
  canvas.height = H * scale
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
    guard: role === 'guard' || role === 'elder' || role === 'king',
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
  installMachinery(stages[level])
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
function refresh(event) {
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
      (Array.from(
        discoveries,
        (s) =>
          '<article><strong>' +
          s +
          '</strong><span>' +
          (graph.resolve(s) && (!graph.resolve(s).aim || selectFoe(foes, graph.resolve(s).aim))
            ? 'Ready'
            : 'Unavailable') +
          '</span></article>'
      ).join('') || 'Your first discovery awaits.')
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
  const recognized = refresh(e)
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
  meter.hidden = phase !== 'playing' || progress.sparks >= 2
  if (meter.hidden) return
  meter.classList.toggle('empty', progress.sparks < 1)
  meter.style.setProperty('--charge', progress.sparks * 50 + '%')
  meter.setAttribute('aria-valuenow', Math.floor(progress.sparks))
}
function cast() {
  if (phase === 'curtain' || phase === 'won' || !input.value.trim()) return
  if (phase === 'walking' || phase === 'intro') {
    queued = true
    refresh()
    return
  }
  const exact = graph.resolve(input.value),
    fix = !exact && graph.repair(input.value)
  if (!exact && (!fix || !progress.mana)) {
    const { message: reason, unknown } = graph.failure(input.value)
    if (fix || unknown) {
      streak = 0
      lastRemark = 'typo'
      noticeCast(null, true)
    }
    tell(fix ? 'Typo Mana empty · Try again' : reason)
    showTyping()
    input.select()
    note(140, 0.18, 0.06, 65)
    return
  }
  const action = exact || fix
  const king = foes.find((f) => f.role === 'king')
  let blocked
  if (action.verb === 'shutdown' && graph.select('cable').length) {
    progress.plant.blocked = 0.75
    blocked = 'Shield powered · follow the cable'
  } else if (action.verb === 'seize' && king?.guard) blocked = 'The ward covers the rotor'
  else if (action.verb === 'short' && !(king?.wet > 0))
    blocked = 'Dry winding · the charge won’t jump'
  else if (action.aim === 'heart' && king)
    blocked =
      king.rotor || king.dynamo
        ? 'No heart · trace the moving parts'
        : 'Armor offline · hit the chassis'
  if (blocked) {
    tell(blocked)
    input.select()
    note(155, 0.2, 0.05, 60)
    return
  }
  const aim = action.aim || (action.verb === 'pour' ? 'nearest' : null)
  const locked = aim
    ? selectFoe(foes, aim)
    : (exact || fix).target?.frozen
      ? (exact || fix).target.owner
      : null
  if (aim && !locked) {
    tell(
      aim === 'heart' && foes.some((f) => f.boss && f.guard)
        ? 'A ward hides the pulse'
        : 'No matching target in sight'
    )
    input.select()
    note(140, 0.18, 0.06, 65)
    return
  }
  tell('')
  const friend = action.verb === 'feed' ? hungry(action) : null
  if (action.verb === 'feed' && !friend) {
    tell('No hungry creature in reach')
    input.select()
    return
  }
  if (['hack', 'hackDrone'].includes(action.verb) && !hackTarget(action.verb === 'hackDrone')) {
    tell('No free machine in signal range')
    input.select()
    return
  }
  if (usesSpark(action)) {
    if (progress.sparks < 1) {
      if (progress.zaps === 2) noticeCast(action, false)
      tell('Spark spent · recharging')
      input.select()
      note(145, 0.14, 0.044, 78)
      return
    }
    progress.sparks--
  }
  noticeCast(action, !!fix)
  const plainPush = action.verb === 'push' && !graph.select('burning').length
  const setup = plainPush || ['take', 'drop'].includes(action.verb)
  if (fix) {
    progress.mana--
    streak = 0
    tell('Typo Mana · Corrected to ' + fix.phrase)
  } else if (!setup) cleanCast()
  for (const key of learnedClues(exact || fix, orb, rushNode, foes, graph.select('burning').length))
    learned.add(key)
  discoveries.add((exact || fix).phrase)
  const { verb, target: o, mods, source } = exact || fix
  if (verb === 'throw' && o?.noun === 'stone' && ++rocksThrown === 2) lastRemark = 'stone'
  const lead = input.value.trim().toLowerCase().split(/\s+/)[0]
  const flight =
    verb === 'throw'
      ? {
          toss: [0.32, 290, 54],
          lob: [0.59, 840, 78],
          hurl: [0.34, 380, 112],
          yeet: [0.28, 400, 185],
        }[lead]
      : null
  if (!setup) {
    chain = lastVerb && verb !== lastVerb ? Math.min(chain + 1, 3) : 0
    lastVerb = verb
  }
  if (!setup && verb !== 'throw') {
    for (const f of foes) f.brace = false
  }
  input.value = ''
  phase = 'playing'
  casts++
  castFlash = 0.35
  syncMusic()
  note(230, 0.32, 0.09, 810)
  const [tipX, tipY] = gemPosition(10, 178 - heroKick, 0)
  burst(tipX, tipY, 26, '#72ffff')
  effects.push({ ring: true, x: tipX, y: tipY, color: cyan, size: 98, age: 0, life: 0.42 })
  const transform = (noun, attrs = {}) => {
    graph.remove(o)
    const keep = o.held && noun === o.noun && !attrs.burning
    graph.add(noun, o.held && !keep ? 312 : o.x, keep ? { ...attrs, held: true, lift: 110 } : attrs)
    burst(o.x, -40, 38, '#ffe19a')
  }
  const launch = (damage, color, area = false, sprite = null, big = false, element = null) => {
    const material = o && props.has(o.noun)
    const size = material ? propSize(o) : 0
    shots.push({
      x: material || o?.noun === 'orb' ? o.x : tipX,
      y: o?.noun === 'orb' ? orb.y : material ? -(o.lift || 0) - size * 0.48 : tipY,
      size,
      angle: o?.angle || 0,
      locked,
      startTime: musicTime,
      duration: landing(flight?.[0] ?? 0.425),
      heart: aim === 'heart',
      damage: damage + (['spark', 'reflect'].includes(verb) ? 0 : chain),
      color,
      area,
      sprite,
      big,
      t: 0,
      verb,
      element,
      flight,
    })
  }
  if (useMachine(verb, o) || useRelic(verb, o, friend)) {
    refresh()
    return
  }
  if (o?.owner && parts[o.owner.role] === o.noun) {
    takePart(o)
    syncParts()
    refresh()
    return
  }
  switch (verb) {
    case 'eat':
      graph.remove(o)
      life = Math.min(5, life + 1)
      combo('Forest medicine', 'Harvest spores → eat seeds')
      float(215, -180, '+ ♥', '#caff80')
      break
    case 'rain':
      setWeather(true)
      float(720, -270, 'Downpour', cyan)
      break
    case 'clear':
      setWeather(false)
      float(720, -270, 'Sunbreak')
      break
    case 'freeze':
      if (o.noun === 'vines') {
        graph.remove(o)
        for (const f of foes)
          if (f.root > 0) {
            f.root = 0
            f.frozen = true
            f.iceFrom = 'vines'
            f.slow = 6
            burst(f.x, -60, 34, cyan)
          }
        combo('Winter garden', 'Grow seeds → freeze vines')
        break
      }
      if (o.noun === 'orb') {
        combo('Cold catch', 'Freeze an orb to recover a heavy projectile')
        graph.add(progress.plant ? 'scrap' : 'stone', orb.x, { big: true })
        clearOrb()
        float(710, -190, 'Crystallized', cyan)
        break
      }
      for (const f of foes)
        if (f.x < 1450 && !f.oil) {
          f.slow = 5
          f.frozen = true
          f.iceFrom = 'rain'
          f.windup = 0
          f.dash = false
          burst(f.x, -90, 45, cyan)
        }
      setWeather(false)
      float(720, -210, 'Frozen', cyan)
      break
    case 'pour': {
      graph.remove(o)
      const soaked = foes.filter(
        (f) => f.hp > 0 && !f.waiting && f.x <= 1450 && Math.abs(f.x - locked.x) <= 240
      )
      for (const f of soaked) {
        f.oil = true
        f.wet = 0
      }
      effects.push({
        pour: true,
        noun: o.noun,
        x: o.x,
        y: o.held ? -130 : -(o.lift || 0) - 40,
        w: propSize(o) * (o.held ? 0.58 : 1),
        targets: soaked,
        age: 0,
        life: 0.82,
      })
      float(
        locked.x,
        locked.y - 160,
        soaked.length > 1 ? 'Oil slick ×' + soaked.length : 'Oil slick'
      )
      break
    }
    case 'lightning':
      for (const f of foes) if (f.x <= 1450 && !f.oil) f.wet = 3
      setWeather(false)
      launch(2, '#90caff', true)
      break
    case 'reflect':
      if (o.noun === 'rush') {
        reverseRush()
        combo('Turnabout', 'Reflect rush')
        break
      }
      launch(3, '#ffb340', false, o.payload || null, true)
      if (foes.includes(o.caster)) shots.at(-1).locked = o.caster
      if (o.payload) shots.at(-1).size = o.size
      clearOrb()
      break
    case 'absorb':
      if (o.payload) {
        graph.add(o.payload, Math.max(300, o.x), { lift: Math.max(0, -o.y - 40), falling: true })
        float(245, -180, 'Caught!', cyan)
      } else {
        life = Math.min(5, life + 1)
        float(245, -180, '+ ♥', cyan)
      }
      clearOrb()
      break
    case 'grow':
      if (o.noun === 'crystal') {
        graph.remove(o)
        crystalWard = true
        burst(178, -75, 45, cyan)
        combo('Glass armor', 'Break shell → grow crystal')
        break
      }
      if (o.noun === 'seeds') {
        transform('vines')
        for (const f of foes)
          if (f.x <= 1450) {
            f.root = 6
            f.windup = 0
            f.dash = false
          }
        combo('Wild garden', 'Harvest spores → grow seeds')
        if (rain) waterVines()
        break
      }
      for (const f of foes)
        if (f.x < 1450) {
          f.slow = 3
          f.dash = false
          f.windup = 0
        }
      transform(o.noun, { big: true, burning: o.burning, shard: o.shard, fuse: o.fuse })
      break
    case 'burn':
      if (o.noun === 'vines') {
        launch(6, '#ff7625', true, null, false, 'fire')
        shots.at(-1).brushfire = true
        transform('ash')
        for (const f of foes) f.root = 0
        combo('Brushfire', 'Grow seeds → burn vines')
        break
      }
      if (o.noun === 'enemy') {
        if (source.stolen) combo('Borrowed flame', 'Steal fire → burn enemy')
        launch(2, '#ff842f', true, null, false, 'fire')
        const shot = shots.at(-1)
        shot.tailwind = gusting()
        shot.x = source.x
        shot.y = -(source.lift || 0) - propSize(source) * 0.72
        graph.remove(source)
        graph.add('ash', source.x)
        burst(source.x, -50, 20, '#ff9922')
      } else {
        const fuse = ['barrel', 'drum'].includes(o.noun)
          ? { startTime: musicTime, duration: landing(6 * secondsPerBeat()), t: 0 }
          : null
        transform(o.noun, { big: o.big, burning: true, fuse })
      }
      if (rain && o.noun !== 'enemy') steam()
      break
    case 'break':
      if (o.noun === 'shield') {
        stripWard()
        break
      }
      launch(2, '#ffcc7b', true)
      const fragments = ['scrap', 'drum'].includes(o.noun)
        ? 'scrap'
        : o.noun === 'barrel'
          ? 'wood'
          : 'stone'
      transform(fragments, { shard: true, burning: o.burning })
      graph.add(fragments, o.x + 65, {
        shard: true,
        burning: o.burning,
      })
      break
    case 'throw': {
      const hot = o.burning || source || ['fire', 'burner'].includes(o.noun),
        big = o.big || mods.includes('big')
      launch(
        (big ? 4 : 2) + (hot ? 1 : 0),
        hot ? '#ff842f' : '#9cffff',
        !!hot,
        o.noun,
        big,
        hot ? 'fire' : null
      )
      if (['fire', 'burner'].includes(o.noun)) transform('ash')
      else graph.remove(o)
      break
    }
    case 'blast':
    case 'shatter':
      if (o.noun === 'crystal') {
        launch(o.charged ? 7 : 3, cyan, true, null, true, 'crystal')
        if (o.charged) combo('Prism storm', 'Break shell → spark crystal → ' + verb + ' crystal')
        else combo('Glass rain', 'Break shell → shatter crystal')
        graph.remove(o)
        break
      }
      if (o.noun === 'shield') {
        const owner = o.owner
        stripWard()
        shove(owner, owner.boss ? 55 : 145)
        float(owner.x, -165, 'Ward shattered', cyan)
        break
      }
      if (o.noun === 'enemy') {
        launch(4, '#baffff', true)
        break
      }
      launch(
        o.big ? 8 : 6,
        verb === 'blast' ? '#ff7829' : '#baffff',
        true,
        null,
        true,
        o.burning ? 'fire' : null
      )
      if (o.burning) {
        combo('Powder keg', 'Ignite fuel → blast it')
        transform('ash')
      } else graph.remove(o)
      break
    case 'scatter': {
      graph.remove(o)
      let sludge = false
      for (const f of foes) {
        if (f.x > 1450) continue
        if (!f.oil && (rain || f.wet > 0)) {
          f.clamped = Math.max(f.clamped || 0, 3)
          f.windup = 0
          f.dash = false
          delete f.hitAt
          burst(f.x, f.y - 26, 32, '#967963', 165)
          sludge = true
        } else {
          f.slow = Math.max(f.slow, 6)
          burst(f.x, -60, 40, '#b3c3cf')
        }
      }
      if (sludge) combo('Sludge', 'Scatter ash over wet enemies to jam them')
      float(690, -170, sludge ? 'Sludge · stuck' : 'Blinded')
      syncRush()
      break
    }
    case 'push':
      for (const f of foes) {
        if (f.x > 1450 || f.reversed) continue
        const charging = f.windup > 0 || f.dash
        if (!charging && f.x > 760) continue
        f.dash = false
        f.windup = 0
        delete f.hitAt
        const resisting = f.windResist > 0
        if (!resisting) f.windResist = 5
        shove(f, resisting ? 12 : f.boss ? 65 : 180)
        if (charging || resisting)
          float(f.x, f.y - 185, charging ? 'Interrupted' : 'Holding ground', cyan)
        burst(f.x, f.y - 38, 30, '#aefffb')
      }
      syncRush()
      if (graph.select('burning').length) {
        combo('Wildfire', 'Ignite fuel → push')
        const fuel = graph.select('burning')[0]
        graph.remove(fuel)
        graph.add('ash', fuel.x)
        launch(4, '#ff8321', true, null, false, 'fire')
        float(690, -190, 'Wildfire!')
      }
      break
    case 'shoot':
      effects.push({ beam: true, tipX, tipY, x: o.x, y: o.y, age: 0, life: 0.19 })
      accent(o.x, o.y, cyan, false)
      burst(o.x, o.y, 32, o.payload ? '#ffc078' : cyan, 310)
      float(o.x, o.y - 50, 'Intercepted!', cyan)
      clearOrb()
      shake = 5
      note(970, 0.2, 0.08, 110)
      break
    case 'spark':
      if (o?.noun === 'crystal') {
        transform('crystal', { charged: true })
        float(o.x, -130, 'Charged!', gold)
      } else launch(1, '#93fcff')
      break
  }
  syncRush()
  syncFrozen()
  refresh()
}
const blastRadius = 330
function inBlast(f, x) {
  return !f.waiting && f.hp > 0 && f.x <= 1450 && Math.hypot(f.x - x, f.y) <= blastRadius
}
function advanceFuses() {
  for (const barrel of graph.select('burning')) {
    const fuse = barrel.fuse
    if (!fuse) continue
    fuse.t = travelProgress(fuse)
    if (fuse.t < 1) continue
    const { x } = barrel
    graph.remove(barrel)
    graph.add('ash', x)
    impact(x, -42, '#ff8523', true)
    note(130, 0.4, 0.09, 32)
    shake = Math.max(shake, 10)
    // Resolve immediately through the ordinary fire, armor and hit rules.
    // A missed blast never queues up against the next group.
    const locked = foes.find((f) => inBlast(f, x))
    if (locked)
      shots.push({
        verb: 'detonate',
        x,
        locked,
        area: true,
        damage: barrel.big ? 5 : 3,
        color: '#ff8523',
        element: 'fire',
        t: 1,
        startTime: musicTime,
        duration: 1,
      })
    refresh()
  }
}
function shotTarget(s) {
  if (s.locked) return s.locked
  if (s.verb === 'lightning') return foes.find((f) => f.boss && f.x <= 1450) || foes[0]
  return foes[0]
}
function tick(dt) {
  for (const d of departures) d.age += dt
  departures = departures.filter((d) => d.age < 1)
  advanceMusic(dt)
  if (phase === 'playing' && life) advanceStrikes()
  if (accents.length) playAccents()
  if (freeze > 0) {
    freeze -= dt
    return
  }
  updateEffects(dt)
  time += dt
  shake = Math.max(0, shake - dt * 42)
  hurt = Math.max(0, hurt - dt)
  castFlash = Math.max(0, castFlash - dt)
  for (const p of dust) {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 480 * dt
    p.ttl -= dt
  }
  dust = dust.filter((p) => p.ttl > 0)
  for (const l of labels) {
    l.ttl -= dt
    l.y -= dt * 65
  }
  labels = labels.filter((l) => l.ttl > 0)
  if (progress.finale) stepFinale(dt)
  moveCamera(dt)
  if (phase === 'curtain') {
    if (!progress.finale) completeForest()
    return
  }
  if (phase === 'won') {
    transition += dt
    if (transition >= 1.5) modal('won')
    return
  }
  if (phase === 'intro') {
    if (transition >= 1) {
      phase = 'playing'
      transition = 0
      burst(178, -6, 35, '#ffd989', 185)
      effects.push({ ring: true, x: 178, y: -6, color: cyan, size: 84, age: 0, life: 0.36 })
      note(154, 0.2, 0.11, 49)
      if (queued) {
        queued = false
        cast()
      }
      refresh()
    }
    return
  }
  if (phase === 'walking') {
    if (transition >= 1) {
      transition = 0
      level++
      phase = 'playing'
      if (stages[level].world !== stages[level - 1].world) life = 5
      else if (level % 2 === 0) life = Math.min(5, life + 1)
      loadWave(carryData(graph.select('held')[0]))
      if (stages[level].entrance) {
        burst(178, -5, 50, gold, 285)
        note(174, 0.3, 0.1, 65)
        shake = 7
      }
      tell(stages[level].name)
      if (queued) {
        queued = false
        cast()
      }
    }
    return
  }
  if (phase !== 'playing') return
  if (progress.sparks < 2) {
    const wasEmpty = progress.sparks < 1
    progress.sparks = Math.min(2, progress.sparks + dt / sparkSeconds)
    if (wasEmpty && progress.sparks >= 1) {
      syncInk()
      if ($('notice').textContent === 'Spark spent · recharging') tell('')
    }
  }
  progress.safe = Math.max(0, progress.safe - dt)
  progress.breath = Math.max(0, progress.breath - dt)
  stepOpening(dt)
  if (progress.plant) stepMachinery(progress.plant, dt)
  if (foes.length) advanceThreats(dt)
  if (!life) return
  syncFrozen()
  advanceFuses()
  foes.sort((a, b) => a.x - b.x)
  for (const s of shots) {
    if (s.locked && !foes.includes(s.locked)) {
      s.t = 1
      continue
    }
    if (!s.locked && foes.length && foes[0].x > 1450) {
      s.waiting = true
      continue
    }
    if (s.waiting) {
      s.waiting = false
      s.startTime = musicTime
      s.t = 0
      s.duration = landing(s.flight?.[0] ?? 0.425)
    }
    s.t = travelProgress(s)
    if (s.t < 1 || !foes.length) continue
    const front = shotTarget(s)
    const hitY = front.y - (front.boss ? 105 : 64)
    if (
      s.verb === 'throw' &&
      front.brace &&
      !(front.guard && ['stone', 'scrap'].includes(s.sprite))
    ) {
      front.cast = 0.34
      tell(orb ? 'Guarded' : 'Counter window')
      if (!orb) {
        orb = graph.add('orb', front.x, {
          y: hitY,
          origin: front.x,
          startY: hitY,
          caster: front,
          payload: s.sprite,
          size: s.size,
          duration: landing(2.85 / enemySpeed),
          startTime: musicTime,
          t: 0,
          age: 0,
        })
        refresh()
      }
      float(front.x, -190, orb?.age === 0 ? 'Returned!' : 'Guarded', gold)
      burst(front.x, hitY, 45, gold)
      note(885, 0.21, 0.08, 390)
      shake = 5
      continue
    }
    if (s.verb === 'throw' && s.element === 'fire' && !['fire', 'burner'].includes(s.sprite)) {
      graph.add('ash', front.x)
      refresh()
    }
    const heavy = s.area || s.big || s.heart
    let connected = false
    for (const f of foes) {
      if (f !== front && (!s.area || f.x > 1450)) continue
      if (s.verb === 'detonate' && !inBlast(f, s.x)) continue
      if (f === front && f.guard && s.verb === 'throw' && ['stone', 'scrap'].includes(s.sprite)) {
        f.guard = false
        f.slow = 2
        shove(f, f.boss ? 60 : (s.flight?.[2] ?? 100))
        burst(f.x, -90, 70, cyan)
        float(f.x, -170, 'Ward broken', cyan)
        if (!s.big) continue
        combo('Siegebreaker', 'Throw a heavy object at a shield')
      }
      let damage = s.damage
      if (s.verb === 'shatter' && f !== front) {
        if (Math.abs(f.x - front.x) > 330) continue
        damage = 2
      }
      if (s.element === 'crystal') effects.push({ bolt: true, x: f.x, life: 0.32, age: 0 })
      if (s.verb === 'lightning') {
        if (f !== front && !(f.wet > 0)) continue
        if (f.wet > 0 || f.boss) {
          combo('Stormcall', 'Rain → lightning')
          damage += 3
          f.wet = 0
        } else damage = 1
        effects.push({ bolt: true, x: f.x, life: 0.32, age: 0 })
        if (f.guard) {
          float(f.x, -165, 'Grounded', cyan)
          continue
        }
      }
      if (s.verb === 'burn' && !s.brushfire && f.guard && !f.oil) {
        if (f === front) float(f.x, -168, 'Deflected', '#9affff')
        continue
      }
      const damped = s.element === 'fire' && !f.oil && (rain || f.wet > 0)
      if (s.element === 'fire') {
        if (f !== front && s.verb === 'burn' && !s.brushfire && !f.oil) {
          if (!s.tailwind || f.x < front.x || f.x - front.x > 460) continue
          combo('Fire weather', 'Cast flame downwind into a pack')
        }
        if (f.oil) {
          combo('Ignition', 'Oil → ignite a coated foe')
          damage += 3
          f.oil = false
          float(f.x, -215, 'Ignition!')
        } else if (damped) {
          f.slow = Math.max(f.slow, 3)
          f.windup = 0
          f.dash = false
          delete f.hitAt
          burst(f.x, f.y - 65, 32, '#dbffff', 205)
          if (f === front) float(f.x, f.y - 145, 'Doused · steam', cyan)
        }
      }
      if (f.frozen && f.slow > 0) {
        if (s.verb === 'shatter' && f.iceFrom === 'rain')
          combo('Deep frost', 'Rain → freeze → shatter enemy')
        damage += 4
        f.frozen = false
        burst(f.x, -85, 64, cyan)
      }
      if (f.dynamo && f.wet > 0 && s.verb === 'reflect') disableSystem(f, 'dynamo')
      if (f.guard && ['throw', 'spark', 'break', 'reflect'].includes(s.verb)) {
        float(f.x, -168, 'Deflected', '#9affff')
        burst(f.x - 80, -80, 20, cyan)
        continue
      }
      if (f === front) {
        if (progress.perks.has('variety') && !progress.verbs.has(s.verb) && s.verb !== 'reflect') {
          progress.verbs.add(s.verb)
          damage++
          float(f.x, f.y - 205, '✦ +1', gold)
        }
      }
      if (species[f.role]) {
        damage = creatureDamage(f, s, damage)
        if (!damage) continue
      }
      if (f.guard && damage > 1) {
        f.guard = false
        burst(f.x, -120, 70, cyan)
      }
      if (f.boss) {
        if (s.heart && f === front && !f.guard) {
          damage += 8
          f.slow = 3
          combo('Heartbreaker', 'Strip the ward → aim at the heart')
          s.color = '#ff496a'
          float(f.x, -183, 'Heart pierced!', '#ffb9ab')
        }
      }
      if (damped) {
        damage = 1
        f.wet = 0
      }
      connected = true
      strike(
        f,
        damage,
        damped ? cyan : s.color,
        s.verb === 'spark' ? 12 : f.boss ? 27 : (s.flight?.[2] ?? 78),
        heavy,
        s
      )
    }
    if (!heavy || !connected) {
      impact(front.x, hitY, s.color, false)
      shake = 7
      note(170, 0.35, 0.16, 32)
    }
    foes = foes.filter((f) => f.hp > 0)
    syncWard()
    syncRush()
    syncFrozen()
    syncParts()
    if (s.verb === 'throw' && lastVerb === 'throw' && foes.length) {
      for (const f of foes) {
        f.brace = true
        f.plant = 0.44
      }
      tell('They’re bracing for another throw')
    }
  }
  shots = shots.filter((s) => s.t < 1)
  if (!foes.length && progress.plant?.printing) {
    if (orb) clearOrb()
    shots = []
    return
  }
  if (!foes.length && progress.reserve.length) {
    if (stages[level].floors && !nextLanding(progress.plant, dt)) return
    // Bolts aimed at the guard cannot hit a speaker who hasn't entered yet.
    shots = []
    const next = progress.reserve.shift()
    next.entering = true
    next.silent = progress.reserve.length > 0
    foes.push(next)
    resetHeckles()
    syncWard()
    syncParts()
    refresh()
    return
  }
  if (!foes.length) {
    clearOrb()
    chime()
    if (level === waves.length - 1) {
      phase = 'won'
      transition = 0
      input.value = ''
      syncInk()
      for (const x of [420, 720, 1020]) {
        effects.push({ bolt: true, x, age: 0, life: 0.36 })
        effects.push({ ring: true, x, y: -182, color: gold, size: 425, age: 0, life: 1.35 })
        burst(x, -185, 88, gold, 630)
      }
    } else {
      depart = camera
      phase = level === stageIndex.elder ? 'curtain' : 'walking'
      setSpellCurtain(phase === 'curtain')
      input.value = ''
      selected.clear()
      refresh()
      if (phase === 'curtain') {
        tell('')
        if (!progress.finale) completeForest()
      } else announceCrossing()
    }
  }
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
function glow(x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color + '00')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function sprite(key, x, y, w, rotation = 0) {
  if (['scrap', 'drum', 'burner'].includes(key)) return factoryProp(key, x, y, w, rotation)
  const img = images[key]
  if (!img.naturalWidth) return
  const h = (w * img.height) / img.width
  ctx.save()
  ctx.translate(x, y - h / 2)
  ctx.rotate(rotation)
  ctx.drawImage(img, -w / 2, -h / 2, w, h)
  if (key === 'barrel') oilMark(w * 0.014)
  ctx.restore()
}
function shadow(x, w) {
  ctx.save()
  ctx.translate(x, 2)
  ctx.scale(1, 0.17)
  glow(0, 0, w * 0.68, '#061725')
  ctx.restore()
}
function badge(x, y, text, lit) {
  ctx.save()
  ctx.translate(x, y)
  ctx.font = 'bold 17px Georgia'
  ctx.textAlign = 'center'
  const w = ctx.measureText(text).width + 29
  ctx.beginPath()
  ctx.roundRect(-w / 2, -29, w, 31, 7)
  ctx.fillStyle = lit ? '#fff1b1' : '#08252ded'
  ctx.fill()
  ctx.strokeStyle = lit ? '#fff' : '#ebce8a'
  ctx.lineWidth = 1.3
  ctx.stroke()
  ctx.fillStyle = lit ? '#0c333a' : gold
  ctx.fillText(text, 0, -8)
  ctx.fillStyle = gold
  ctx.rotate(Math.PI / 4)
  ctx.fillRect(4, 4, 6, 6)
  ctx.restore()
}
function propSize(o) {
  return (
    {
      scrap: 98,
      drum: 94,
      burner: 106,
      battery: 68,
      berry: 64,
      bell: 64,
      flute: 76,
      fire: 108,
      barrel: 88,
      stone: 101,
      wood: 72,
      ash: 58,
      seeds: 68,
      crystal: 78,
    }[o.noun] * (o.big ? 1.38 : o.shard ? 0.62 : 1)
  )
}
function item(o, dx) {
  if (o.held) {
    ctx.save()
    ctx.translate(o.x + dx, -110 + 6 * Math.sin(time * 4))
    ctx.scale(0.58, 0.58)
    glow(0, -34, 62, '#5bfaff')
    item({ noun: o.noun, x: 0, big: o.big, charged: o.charged }, 0)
    ctx.restore()
    return
  }
  if (['battery', 'berry', 'bell', 'flute'].includes(o.noun)) {
    drawRelic(o.noun, o.x + dx, -(o.lift || 0))
    return
  }
  const x = o.x + dx,
    lit = selected.has(o),
    y = 6 - (o.lift || 0),
    w = propSize(o)
  shadow(x, w)
  if (o.wreck) glow(x, y - w / 2, w * 0.81, cyan)
  if (lit) {
    glow(x, y - w / 2, w, cyan)
    if (progress.plant) {
      ctx.save()
      ctx.translate(x, y - w * 0.54)
      focusBrackets(w * 0.57, w * 0.48)
      ctx.restore()
    }
  }
  if (o.burning || ['fire', 'burner'].includes(o.noun)) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    glow(x, y - w * 0.78, w * (0.8 + 0.08 * Math.sin(time * 10)), '#ff7600')
    ctx.restore()
    for (let i = 0; i < 14; i++) {
      const n = (time * 1.3 + i * 0.37) % 1
      glow(x + Math.sin(i * 42 + n * 3) * 20, y - w * 0.6 - n * 75, 4 * (1 - n), '#ffb81a')
    }
  }
  if (o.noun === 'seeds' || o.noun === 'crystal') drawLoot(o, x, y, w)
  else if (o.noun === 'ash') {
    ctx.save()
    ctx.translate(x, y - 7)
    for (let i = 0; i < 32; i++) {
      const u = Math.sin(i * 37)
      ctx.fillStyle = ['#342e42', '#555062', '#868395', '#ef693a'][i % 4]
      ctx.beginPath()
      ctx.ellipse(
        u * 33,
        -(1 - Math.abs(u)) * 16 * Math.abs(Math.sin(i * 24)),
        i % 4 === 3 ? 2 : 8,
        3,
        0,
        0,
        Math.PI * 2
      )
      ctx.fill()
    }
    for (let i = 0; i < 6; i++) {
      const t = (time * 0.5 + i * 0.17) % 1
      ctx.globalAlpha = 0.5 * (1 - t)
      glow(13 * Math.sin(i + t * 2), -12 - 47 * t, 10 + t * 20, '#554f62')
    }
    ctx.restore()
  } else if (o.noun === 'wood') {
    ctx.save()
    ctx.translate(x, y - 9)
    for (let j = 0; j < 4; j++) {
      ctx.rotate(j % 2 ? 0.6 : -0.44)
      ctx.fillStyle = '#9b4a1f'
      ctx.strokeStyle = '#251919'
      ctx.lineWidth = 3
      ctx.fillRect(-w / 2, -j * 8, w, 12)
      ctx.strokeRect(-w / 2, -j * 8, w, 12)
    }
    ctx.restore()
  } else sprite(o.noun, x, y, w, o.angle || 0)
  if (o.fuse) drawFuse(x, y, w, o.fuse.t)
  else if (o.burning) flames(x, y - w * 0.84, w * 1.25)
  if (o.burning || ['fire', 'burner'].includes(o.noun)) flames(x, y - w * 0.62, w * 0.9)
}
function draw() {
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  const ground = H * 0.724
  if (crossing()) {
    drawCrossing(crossing(), ground)
    return drawReward()
  }
  ctx.save()
  ctx.translate(shake * (Math.random() - 0.5), shake * (Math.random() - 0.5))
  ctx.translate(720, ground)
  ctx.scale(zoom, zoom)
  ctx.translate(-720, -ground)
  paintForest(ground)
  ctx.translate(-camera, ground)
  const groove = beatAt(musicTime)
  if (!progress.plant)
    for (let i = 0; i < 100; i++) {
      const x = (i * 413.6 + time * 8 + Math.sin(time + i) * 15 + 1500000 - distance * 0.58) % 1500
      const y = -H * (0.04 + ((i * 0.371) % 0.62)) + Math.sin(time * 0.9 + i) * 25
      const size =
        (2 + 2 * Math.sin(i + time * 2)) * (1 + 0.34 * Math.cos(2 * Math.PI * groove - x * 0.01))
      ctx.save()
      ctx.translate(camera, 0)
      glow(x, y, size * 3, '#ffcf41')
      ctx.fillStyle = '#fffdba'
      ctx.fillRect(x, y, size, size)
      ctx.restore()
    }
  if (stages[level].realm === undefined) drawChorus()
  drawDepartures()
  if (phase === 'playing') drawOpening()
  for (const obj of graph.nodes.values())
    if (props.has(obj.noun)) item(obj, obj.held && phase === 'walking' ? walkDistance() : 0)
  if (phase === 'walking') {
    for (const [noun, x] of clearings[level + 1]) item({ noun, x }, spacing)
    const upcoming = waves[level + 1]
    for (const [x, , , role] of stages[level + 1].sequential ? upcoming.slice(0, 1) : upcoming) {
      const boss = role === 'elder'
      shadow(spacing + x, boss ? 227 : 132)
      if (role === 'oak') drawOak(spacing + x, 0, 211, 0)
      else if (species[role]) drawSpecies({ role }, spacing + x, role === 'moth' ? -123 : 0, 132)
      else pose(boss ? 'elder' : 'imp', 8, spacing + x, 0, boss ? 227 : 132)
    }
  }
  drawMage()
  if (progress.safe > 0) {
    ctx.save()
    ctx.globalAlpha = Math.min(0.74, progress.safe) * (0.8 + 0.2 * Math.cos(time * 12))
    sigil(178, -82, 100, -time)
    ctx.restore()
  }
  if (crystalWard && phase !== 'walking') sigil(178, -82, 102, time * 0.3)
  drawRemains()
  if (progress.finale) drawFinale(ground)
  const preview = input.value ? graph.resolve(input.value) : null
  const marked = preview?.aim ? selectFoe(foes, preview.aim) : preview?.target?.owner
  // Keep approaching machines in front of the king's ward. Do not reorder
  // the combat array, which controls targeting.
  const urgent = (f) => Number(f.windup > 0 || f.dash)
  const paintOrder = progress.plant
    ? [...foes].sort((a, b) => urgent(a) - urgent(b) || b.x - a.x)
    : foes
  for (const f of paintOrder) {
    const w =
        machineSize[f.role] ||
        (f.role === 'oak'
          ? 211
          : f.boss
            ? 298
            : visitors[f.role]
              ? 166
              : f.role === 'snail'
                ? 166
                : 132),
      x = f.x
    if (f === marked) sigil(x, f.y - w * 0.46, w * 0.63, time * 0.52)
    drawFoe(f, w)
    ctx.save()
    ctx.translate(0, f.y)
    const width = progress.plant ? 86 : 72,
      y = -w * 0.96 - 13
    if (!f.boss) {
      ctx.fillStyle = '#170d20'
      ctx.beginPath()
      ctx.roundRect(x - width / 2 - 3, y - 3, width + 6, 12, 6)
      ctx.fill()
      ctx.fillStyle = progress.plant ? '#ff7584' : '#ff4669'
      ctx.fillRect(x - width / 2, y, (width * f.hp) / f.max, 6)
    }
    paintThreat(f, w)
    if (f.clamped > 0 && progress.plant?.jam > 0) {
      alloy(x - 49, -25, 98, 20)
      for (const side of [-1, 1]) hub(x + side * 35, -16, 8, '#ff453d')
    }
    if (f.root > 0) drawRoots(x, w)
    if (f.frozen && f.slow > 0) paintIce(w, x)
    if (f.boss && !f.guard) drawHeart(x, -135)
    if (f.role === 'king') drawArmor(f, x, y)
    ctx.restore()
  }
  for (const s of shots) {
    const f = shotTarget(s)
    if (!f || !s.t || s.verb === 'lightning') continue
    for (let i = 10; i >= 0; i--) {
      const t = Math.max(0, s.t - i * 0.016),
        x = s.x + (f.x - s.x) * t,
        y = s.y + (f.y - (f.boss ? 105 : 64) - s.y) * t - (s.flight?.[1] ?? 510) * t * (1 - t)
      glow(x, y, (12 - i) * (s.area ? 6 : 3), s.color)
      if (i === 9 || i === 5) quaver(x, y - 20, 0.85, t * 0.9 - 0.4, gold)
      if (!i) trail(x, y, s.color, s.area)
      if (!i && s.sprite) {
        const w = s.size * (s.big && s.size < 119 ? 1 + t * 0.45 : 1)
        shadow(x, w * 0.84)
        if (s.sprite === 'wood') item({ noun: 'wood', x, lift: -y - 13 }, 0)
        else if (!['fire', 'burner'].includes(s.sprite))
          sprite(s.sprite, x, y + w * 0.5, w, s.angle + t * 6)
        if (s.element === 'fire') flames(x, y + w * 0.1, w)
      }
    }
  }
  paintOrb()
  renderEffects()
  const elder = foes.find((f) => f.boss)
  if (elder) drawEclipse(elder, ground)
  for (const p of dust) {
    ctx.globalAlpha = Math.min(1, p.ttl * 3)
    ctx.fillStyle = p.color
    ctx.fillRect(p.x, p.y, p.r, p.r)
  }
  ctx.textAlign = 'center'
  ctx.font = 'bold 32px Georgia'
  ctx.lineWidth = 5
  for (const l of labels) {
    ctx.globalAlpha = Math.min(1, l.ttl * 3)
    ctx.strokeStyle = '#081820'
    ctx.strokeText(l.text, l.x, l.y)
    ctx.fillStyle = l.color
    ctx.fillText(l.text, l.x, l.y)
  }
  if (chain > 0) {
    ctx.globalAlpha = 1
    ctx.font = 'bold 21px Georgia'
    ctx.strokeStyle = '#08222b'
    ctx.strokeText('✦  +' + chain + ' chain', 165, -192)
    ctx.fillStyle = gold
    ctx.fillText('✦  +' + chain + ' chain', 165, -192)
  }
  drawHeckle(ground)
  ctx.restore()
  drawReward()
  if (hurt > 0) {
    ctx.fillStyle = 'rgba(255,22,55,' + hurt * 0.62 + ')'
    ctx.fillRect(0, 0, 1440, H)
  }
}
let previous = performance.now()
function frame(now) {
  if ($('intermission').open) {
    advanceMusic((now - previous) / 1000)
    updateTally(now)
  } else if (!panel.open) {
    const elapsed = (now - previous) / 1000
    const speed = typing.live
    if (phase !== 'curtain') typing.advance(elapsed)
    if (speed !== typing.live) $('wpm').textContent = typing.live + ' WPM'
    tick(Math.min(0.05, elapsed))
    showSparkMeter()
    updateHeckles()
    updateClue()
    draw()
  }
  spectator?.advance(Math.min(0.05, (now - previous) / 1000))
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
