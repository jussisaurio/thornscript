// Each clue offers one word in context. Keep the command itself for the player.
const clues = {
  pressure: [
    'The *valve* is bleeding pressure before it reaches the press.',
    'Can you *close* the escape route?',
  ],
  split: ['One fuse. Where should the *power* go?', 'Try to *route* it to a machine.'],
  weld: ['Wreckage is still *scrap*.', 'Could you *weld* yourself some armor?'],
  hack: ['The *radio* blinks in time with a machine.', 'Try to *hack* its signal.'],
  cable: ['A live *cable* feeds the blue shield.', 'Can you *cut* its power?'],
  assembly: ['The *assembly* is exposed.', 'You can *break* the printer now.'],
  boosted: ['The needle is pinned. The *piston* is ready.'],
  rotor: ['The *rotor* turns with his feet.', 'A heavy press could *jam* that drive.'],
  dynamo: [
    'The *dynamo* sparks before each shot.',
    'A leak in the *coolant* tank could wet the winding.',
  ],
  grounded: ['Water bridges the gap. A *spark* could short the dynamo.'],
  haul: ['The *crane* rail ends above the hatch.'],

  magnet: ['Loose metal jumps toward the *magnet*.', 'Try to *activate* the crane.'],
  fan: ['The *fan* blows straight at you.', 'Can you *reverse* the airflow?'],
  coil: ['A wet wire arcs to the *coil*.', 'Try to *charge* the winding.'],
  gusts: ['The *wind* carries fire down the line.'],
  foundry: ['Heavy *scrap* can crack a ward.'],
  redDrum: ['A lit *drum* explodes after six beats.', 'Try to *pour* what’s inside.'],
  drive: ['What if the belt ran in *reverse*?', 'A *jam* in the gears could pin their feet.'],
  steamworks: ['A hiss from the *valve*. Drones hate moisture.', 'Try to *vent* the pressure.'],
  press: ['The *piston* hangs just above the floor.', 'You can *slam* the press down.'],
  drone: ['A *drone* fires from above the belt.'],
  machine: ['Try to *take* a power cell.'],
  battery: ['Wet circuitry hates an *overload*.', 'You could *drain* that cell for protection.'],
  king: ['Two machines power the *king*’s armor.'],
  pocket: [
    'You can *take* one thing into the next room.',
    'Hands full? *Drop* something to set it down.',
  ],
  hungry: ['One berry could *feed* a hungry creature.', 'Red fruit is good to *eat*, too.'],
  bells: ['The flock turns when the bells *ring*.'],
  music: ['The violinists need someone to *play* the other part.'],
  eclipse: ['A single *ring* can interrupt the eclipse.'],
  elder: [
    'The Elder’s *ward* hides a pulse beneath the bark.',
    'A heavy *stone* can crack that blue shell.',
  ],
  heart: ['See that pulse? Aim at the *heart*.', 'A precise *shot* can stagger the Elder.'],
  moth: [
    'An Ember *Moth* feeds on fire. Its wings look hot.',
    'What if you could *steal* the heat from its wings?',
    'A little *rain* can ground a flying threat.',
  ],
  stolen: ['That stolen *fire* is yours to cast.'],
  cap: [
    'The *mushroom* heals its allies with green dust.',
    'You could *harvest* that dust before it heals anyone.',
    'Those drifting lights are *spores*.',
  ],
  seeds: [
    'Stolen *seeds* can feed you or take root.',
    'Hungry? Try to *eat* what you picked.',
    'Make those seeds *grow* to trap the pack.',
  ],
  vines: ['Living *vines* burn or freeze. Which will you choose?'],
  snail: [
    'The Glassback hides behind a *shell* of crystal.',
    'A heavy impact can *break* that armor.',
  ],
  crystal: [
    'A *crystal* can store a little electricity.',
    'Need cover? *Grow* the gem into armor.',
    'Even one *spark* might fill that gem.',
  ],
  charged: ['That humming gem is ready to *blast*.'],
  start: ['Even a small hand can *throw* something heavy.'],
  orb: [
    'The red *orb* holds magic you can steal.',
    'Low on hearts? *Absorb* incoming magic.',
    'A little *cold* can turn magic into something solid.',
  ],
  return: [
    'Those red sparks mean you can *catch* it.',
    'You can *shoot* an incoming object out of the air.',
  ],
  rush: ['A red streak warns of a *charge*.', 'Could you *reverse* all that momentum?'],
  brace: ['Gold arrows warn of a return. Be ready to *catch* it.'],
  ice: ['Ice makes even a monster brittle enough to *shatter*.'],
  cluster: ['One *pour* could reach all three.'],
  oil: ['That dark coating is *oil*. A little heat goes a long way.'],
  fuse: ['Six beats to detonation. Still time to *throw* it.'],
  blaze: [
    'A gust of *wind* could carry those flames further.',
    'Something burning is ready to *explode*.',
  ],
  grown: ['Bigger things scatter more pieces when they *shatter*.'],
  rain: [
    'Wet enemies conduct *lightning*.',
    'Rain smothers *fire*. Oil floats.',
    'What would happen if the raindrops began to *freeze*?',
  ],
  shield: ['That blue *shield* looks brittle.', 'Add *at* to aim past the nearest foe.'],
  fuel: ['A lit *barrel* explodes after six beats.', 'Wait for a tight group before you *pour*.'],
  weather: ['You can call for *rain* once in this clearing.'],
  ash: ['A handful of *ash* could blind the pack.'],
  size: ['Magic can make small things *grow*.'],
  aim: ['Use *at* to pick a target beyond the first enemy.'],
  last: ['Empty hands? You can still *shoot*.'],
}

function opportunities({ phase, orb, rush, foes, graph, rain }) {
  if (phase === 'walking' || phase === 'won') return []
  const keys = []
  if (phase === 'ready') keys.push('start')
  for (const name of ['magnet', 'fan', 'coil']) if (graph.select(name).length) keys.push(name)
  if (orb) keys.push(orb.payload ? 'return' : 'orb')
  if (rush) keys.push('rush')
  const visible = foes.filter((f) => f.x <= 1450)
  if (graph.select('valve').length && visible.some((f) => f.role === 'drone' && !(f.wet > 0)))
    keys.push('steamworks')
  if (graph.select('belt').length) keys.push('drive')
  if (graph.select('piston').length) keys.push('press')
  const elder = visible.find((f) => f.boss)
  if (elder?.eclipse > 0) keys.unshift('eclipse')
  if (graph.select('held').length && graph.select('held')[0].noun === 'berry') keys.push('hungry')
  if (
    !graph.select('held').length &&
    (graph.select('flute').length || graph.select('bell').length) &&
    visible.some((f) => f.role === 'ghost' || f.role === 'griffin')
  )
    keys.push('pocket')
  if (visible.some((f) => f.role === 'ghost')) keys.push('music')
  if (visible.some((f) => f.role === 'griffin')) keys.push('bells')
  if (visible.some((f) => f.role === 'mole')) keys.push('pocket', 'hungry')
  if (graph.select('held')[0]?.noun === 'battery') keys.push('battery')
  if (visible.some((f) => f.role === 'king')) keys.push('king')
  if (visible.some((f) => f.role === 'drone' && !rain)) keys.push('drone')
  if (graph.select('battery').length) keys.push('machine')
  if (elder) keys.push(elder.guard ? 'elder' : 'heart')
  if (visible.some((f) => f.brace)) keys.push('brace')
  if (visible.some((f) => f.frozen)) keys.push('ice')
  const has = (tag) => graph.index.get(tag)?.size > 0
  if (visible.some((f) => f.oil) && has('hot')) keys.push('oil')
  if (graph.select('burning').some((o) => o.fuse)) keys.unshift('fuse')
  else if (has('burning')) keys.push('blaze')
  if (has('big')) keys.push('grown')
  if (has('charged')) keys.push('charged')
  else if (has('crystal')) keys.push('crystal')
  if (has('vines')) keys.push('vines')
  if (has('seeds')) keys.push('seeds')
  if (graph.select('fire').some((o) => o.stolen)) keys.push('stolen')
  if (has('wings')) keys.push('moth')
  if (has('spores')) keys.push('cap')
  if (has('shell')) keys.push('snail')
  if (rain) keys.push('rain')
  if (visible.some((f) => f.guard)) keys.push('shield')
  if (has('scrap')) keys.push('foundry')
  if (has('drum') && !has('burning')) keys.push('redDrum')
  else if (has('barrel') && !has('burning') && has('hot')) keys.push('fuel')
  if (has('ash')) keys.push('ash')
  if (!rain && !has('dry') && !has('factory')) keys.push('weather')
  if (graph.select('portable').some((o) => !o.big)) keys.push('size')
  if (visible.length > 1) keys.push('aim')
  keys.push('last')
  return keys
}

function learnedClues(action, orb, rush, foes, burning) {
  const { verb, target, aim } = action
  const keys = ['start']
  if (aim) keys.push('aim')
  const lesson = {
    scrap: 'foundry',
    drum: 'redDrum',
    belt: 'drive',
    valve: 'steamworks',
    piston: 'press',
    wings: 'moth',
    spores: 'cap',
    seeds: 'seeds',
    vines: 'vines',
    shell: 'snail',
    crystal: target?.charged ? 'charged' : 'crystal',
  }
  if (lesson[target?.noun]) keys.push(lesson[target.noun])
  if (action.source?.stolen) keys.push('stolen')
  if (target?.noun === 'orb') keys.push(orb?.payload ? 'return' : 'orb')
  if (target?.noun === 'rush' || (verb === 'push' && rush)) keys.push('rush')
  if (verb !== 'throw' && foes.some((f) => f.brace)) keys.push('brace')
  if (target?.noun === 'shield' || (aim === 'shield' && ['stone', 'scrap'].includes(target?.noun)))
    keys.push('shield')
  if ((verb === 'burn' && ['barrel', 'drum'].includes(target?.noun)) || verb === 'pour')
    keys.push('fuel')
  if (verb === 'burn' && foes.some((f) => f.oil)) keys.push('oil')
  if (verb === 'blast' || (verb === 'push' && burning)) keys.push('blaze')
  if (verb === 'shatter' && target?.frozen) keys.push('ice')
  if (verb === 'shatter' && target?.big) keys.push('grown')
  if (verb === 'lightning' || (verb === 'freeze' && target?.noun === 'rain')) keys.push('rain')
  const lessons = { spark: 'last', shoot: 'last', grow: 'size', rain: 'weather', scatter: 'ash' }
  if (lessons[verb]) keys.push(lessons[verb])
  return keys
}

const crossingTips = [
  'Something blue flickers through the trees.',
  'The next pack travels shoulder to shoulder.',
  'A red spark drifts upstream.',
  'A heavy footfall follows the patter of little feet.',
  'Look up. Storm clouds change which spells work.',
  'Something with burning wings circles the next clearing.',
  'Watch for a trail of green healing spores.',
  'A crystal shell can become a weapon or a shield.',
  'Look for ways to combine gifts from different creatures.',
  'The storm is back. Watch for reflected magic.',
  'A stomach growls beneath the roots.',
  'Something in the clouds answers the chime.',
  'The dead still remember how to play a duet.',
  'A pulse beats beneath the bark.',
  'The floor moves. Which way should it run?',
  'Pressure builds in the pipes.',
  'Some loose bolts are falling upwards.',
  'A ribbon snaps in the draft.',
  'Something hums behind the pipes.',
  'Two production lines meet here.',
  'A needle jumps as the pipe seals.',
  'Two cables run to a single fuse.',
  'Nothing goes to waste down here.',
  'Someone is broadcasting on this frequency.',
  'They keep coming from the same hatch.',
  'Follow the rail to its end.',
  'Three floors to go.',
  'The night crew works without a break.',
  'One motor marches. One winding sings.',
]
const learned = new Set(),
  shown = new Set()
let activeClue = '',
  until = 0,
  displayed = '',
  deck = [],
  page = 0
function sceneClues() {
  const keys = opportunities({
    phase: level === 0 && !casts && phase === 'playing' ? 'ready' : phase,
    orb,
    rush: rushNode,
    foes,
    graph,
    rain,
  })
  if (
    stages[level].id === 'cinders' &&
    foes.length === 3 &&
    keys.includes('fuel') &&
    !keys.includes('oil')
  )
    keys.unshift('cluster')
  if (gusting()) keys.unshift('gusts')
  if (graph.select('wreck').length) keys.unshift('weld')
  if (graph.select('radio').length) keys.unshift('hack')
  if (graph.select('valve')[0]?.hydraulic && graph.select('piston').length) keys.unshift('pressure')
  if (progress.plant?.pressurized) keys.unshift('boosted')
  const king = foes.find((f) => f.role === 'king' && f.x <= 1450)
  if (king?.rotor) keys.unshift('rotor')
  if (king?.dynamo) keys.unshift(king.wet > 0 ? 'grounded' : 'dynamo')
  if (graph.select('shared').length) keys.unshift('split')
  if (progress.plant?.printing) {
    keys.unshift(graph.select('cable').length ? 'cable' : 'assembly')
    if (graph.select('magnet').length) keys.unshift('haul')
  }
  return keys
}
function clueText(text) {
  return text.replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
}
function updateClue() {
  if (phase === 'curtain') {
    if (displayed) $('clue').textContent = displayed = ''
    return
  }
  // Automatic clues stay with the lesson. Manual hints still expose the full scene.
  const stage = stages[level]
  const focus = progress.opening?.active || stage.sequential ? stage.focus : null
  const observing =
    progress.opening?.active &&
    progress.opening.age < 3 &&
    [
      'pressure',
      'split',
      'pirate',
      'assembly',
      'dock',
      'gantry',
      'relay',
      'draft',
      'mooncap',
      'hollow',
      'bells',
      'recital',
      'choir',
      'stormbridge',
      'ember',
      'ironworks',
    ].includes(stage.id)
  const keys = observing
    ? []
    : sceneClues().filter(
        (key) =>
          !learned.has(key) &&
          (!focus ||
            focus.includes(key) ||
            (stage.id !== 'draft' && ['orb', 'return'].includes(key)))
      )
  $('hint').disabled = phase === 'walking'
  const next = keys.find((key) => !shown.has(key))
  const urgent =
    [
      'eclipse',
      'orb',
      'return',
      'rush',
      'stolen',
      'seeds',
      'vines',
      'crystal',
      'charged',
      'moth',
      'cap',
      'snail',
    ].includes(next) && !['orb', 'return', 'rush'].includes(activeClue)
  if (!keys.includes(activeClue) || time >= until || urgent) {
    activeClue = next || ''
    if (activeClue) {
      shown.add(activeClue)
      until = activeClue === 'start' ? Infinity : time + 5
    }
  }
  const text = queued
    ? phase === 'intro'
      ? 'Spell ready on landing'
      : 'Spell ready for the next wave'
    : phase === 'walking'
      ? crossingTips[level]
      : level !== stageIndex.whisperwood &&
          heckle &&
          !journal.has('Last word') &&
          !foes.some((f) => f.eclipse > 0)
        ? 'Type their *own words* back to interrupt them.'
        : activeClue
          ? clues[activeClue][0]
          : 'Tab · Spellbook     ✦     Esc · Pause'
  if (text !== displayed) {
    displayed = text
    const clue = $('clue')
    clue.innerHTML = clueText(text)
    if (
      phase === 'playing' &&
      text.includes('*') &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      clue.animate?.(
        [
          { color: '#fff8c6', textShadow: '0 0 12px #f7bd4c', transform: 'translateY(-3px)' },
          { color: '#fff8c6', offset: 0.35 },
          { color: '#e8dfc7', transform: 'none' },
        ],
        { duration: 900 }
      )
    }
  }
}
function moreClues() {
  if (!panel.open) {
    if (phase === 'walking') return
    const keys = sceneClues()
    deck = keys
      .flatMap((key) => clues[key])
      .filter(
        (text) => (!graph.index.get('dry')?.size && !progress.plant) || !text.includes('*rain*')
      )
    // The player has already seen the footer. Start with new information.
    if (deck.length > 1 && deck[0] === displayed) deck.push(deck.shift())
    if (!deck.length) return
    page = 0
    mode = 'hint'
    $('retry').hidden = true
    panel.querySelector('h1').textContent = 'A little hint'
    $('resume').textContent = 'Resume ↵'
    panel.showModal()
    syncMusic()
  } else if (mode === 'hint') page = (page + 1) % deck.length
  else return
  panel.querySelector('section').innerHTML =
    '<p class="hint">' +
    clueText(deck[page]) +
    '</p>' +
    (deck.length > 1 ? '<button id="another">Another clue &nbsp; ?</button>' : '')
  if (deck.length > 1) $('another').onclick = moreClues
}
if (typeof module !== 'undefined') module.exports = { opportunities, learnedClues, clues }
