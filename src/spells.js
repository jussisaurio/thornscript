// Stable entity IDs connect scene objects to a reverse property index.
// Rules join one or more property sets, so new materials need no phrase table.
const vocabulary = typeof module === 'undefined' ? { lexicon, reviewed } : require('./vocabulary')
const canonical = new Map()
for (const [word, synonyms] of Object.entries(vocabulary.lexicon))
  for (const key of [word, ...synonyms.split(' ')]) canonical.set(key, word)
for (const [word, synonyms] of Object.entries(vocabulary.reviewed))
  for (const key of synonyms.split(' ')) if (!canonical.has(key)) canonical.set(key, word)

const materials = {
  cable: [],
  rotor: [],
  coolant: [],
  dynamo: [],
  assembly: [],
  radio: [],
  magnet: [],
  fan: [],
  coil: [],
  factory: [],
  belt: [],
  valve: [],
  piston: [],
  battery: ['keepsake'],
  berry: ['keepsake'],
  bell: ['keepsake'],
  flute: ['keepsake'],
  wings: ['winged'],
  spores: ['healing'],
  seeds: ['plantable'],
  vines: ['tangled'],
  shell: ['carapace'],
  crystal: ['conductor'],
  scrap: ['solid', 'portable', 'heavy'],
  drum: ['solid', 'portable', 'fuel', 'container'],
  burner: ['hot'],
  stone: ['solid', 'portable', 'heavy'],
  barrel: ['solid', 'portable', 'fuel', 'container'],
  wood: ['portable', 'fuel'],
  fire: ['hot'],
  ash: ['powder'],
  enemy: ['alive'],
  shield: ['defense'],
  orb: ['incoming'],
  rush: ['charging'],
  rain: ['storm'],
  sun: ['sunny'],
}
const rules = [
  ['absorb', ['winged'], 'Steal the flame from a moth'],
  ['harvest', ['healing'], 'Take a healer’s spores'],
  ['eat', ['plantable'], 'Recover a heart'],
  ['grow', ['plantable'], 'Bind the pack in vines'],
  ['burn', ['tangled', 'hot'], 'Set the roots ablaze'],
  ['break', ['carapace'], 'Pry off a crystal shell'],
  ['grow', ['conductor'], 'Grow a personal ward'],
  ['freeze', ['tangled'], 'Turn a tangle into ice'],
  ['spark', ['conductor'], 'Charge a crystal'],
  ['blast', ['charged'], 'Discharge crystal energy'],
  ['shatter', ['conductor'], 'Shower foes with fragments'],
  ['shoot', ['incoming'], 'Destroy an incoming projectile'],
  ['reflect', ['charging'], 'Reverse a charge'],
  ['pour', ['container'], 'Splash the target and nearby enemies with oil'],
  ['clear', ['storm'], 'Disperse the storm'],
  ['freeze', ['incoming'], 'Solidify a curse into a boulder'],
  ['shatter', ['brittle'], 'Break a ward, frozen enemy or enlarged object'],
  ['freeze', ['storm'], 'Freeze the rain'],
  ['burn', ['alive', 'hot'], 'Ignite the nearest enemy'],
  ['lightning', ['storm'], 'Discharge the storm through wet foes'],
  ['break', ['defense'], 'Strip a ward'],
  ['reflect', ['incoming'], 'Return hostile magic'],
  ['absorb', ['incoming'], 'Steal health from a curse'],
  ['throw', ['portable'], 'Launch at the nearest foe'],
  ['burn', ['fuel', 'hot'], 'Light it for splash damage'],
  ['break', ['solid'], 'Split it into smaller pieces'],
  ['grow', ['portable'], 'Double its impact'],
  ['blast', ['burning'], 'Explode across the field'],
  ['scatter', ['powder'], 'Blind and slow the pack'],
  ['throw', ['hot'], 'Sling a flame and leave ash'],
  ['push', ['alive'], 'Push nearby enemies back or interrupt a charge'],
  ['spark', [], 'Strike the nearest foe'],
]
// Recipes depend on membership, tags and the current projectile payload. Keep the
// derived map outside snapshots so cloned timelines bind their own targets.
const recipeCache = new WeakMap()
class SpellGraph {
  nodes = new Map()
  index = new Map()
  next = 0
  add(noun, x, props = {}) {
    recipeCache.delete(this)
    const node = { id: ++this.next, noun, x, ...props }
    this.nodes.set(node.id, node)
    const tags = [noun, ...materials[noun], ...Object.keys(props).filter((k) => props[k] === true)]
    if (props.burning) tags.push('hot')
    if (noun === 'shield' || props.frozen || props.big) tags.push('brittle')
    for (const tag of tags) {
      if (!this.index.has(tag)) this.index.set(tag, new Set())
      this.index.get(tag).add(node.id)
    }
    return node
  }
  remove(node) {
    recipeCache.delete(this)
    this.nodes.delete(node.id)
    for (const ids of this.index.values()) ids.delete(node.id)
  }
  select(tag) {
    const ids = this.index.get(tag)
    const result = []
    if (ids) for (const id of ids) result.push(this.nodes.get(id))
    return result
  }
  choices() {
    const cached = recipeCache.get(this)
    const incoming = this.select('orb')[0]?.payload
    if (cached && cached.incoming === incoming) return cached.options
    const out = new Map()
    const emit = (phrase, verb, target, desc, source, mods = []) => {
      if (!out.has(phrase) || target?.held)
        out.set(phrase, { phrase, verb, target, source, desc, mods })
    }
    const held = this.select('held')[0]
    for (const obj of [
      ...this.select('portable'),
      ...this.select('keepsake'),
      ...this.select('seeds'),
      ...this.select('crystal'),
    ]) {
      if (!obj.held && !obj.burning && obj.noun !== held?.noun)
        emit('take ' + obj.noun, 'take', obj, 'Carry into the next clearing')
    }
    if (held) {
      emit('drop ' + held.noun, 'drop', held, 'Put it back on the ground')
      if (held.noun === 'battery') {
        emit('overload battery', 'overload', held, 'Short out wet machines')
        emit('absorb battery', 'power', held, 'Convert the charge into a ward')
      }
      if (held.noun === 'berry') {
        for (const target of ['mole', 'griffin', 'enemy'])
          emit('feed ' + target, 'feed', held, 'Befriend a hungry creature')
        emit('eat berry', 'snack', held, 'Recover one heart')
      }
      if (held.noun === 'bell')
        emit('ring bell', 'ring', held, 'Call the flock or interrupt an eclipse')
      if (held.noun === 'flute') emit('play flute', 'play', held, 'Join the ghost’s melody')
    }
    const heat = this.select('hot')[0]
    for (const [verb, [tag, requires], desc] of rules) {
      if (requires && !this.index.get(requires)?.size) continue
      if (!tag) {
        emit(verb, verb, null, desc)
        continue
      }
      for (const obj of this.select(tag)) {
        if (verb === 'spark' && obj.charged) continue
        if (verb === 'pour' && obj.burning) continue
        if ((verb === 'grow' && obj.big) || (verb === 'break' && obj.shard)) continue
        if ((verb === 'burn' && obj.burning) || (tag === 'hot' && obj.burning)) continue
        const base = verb + ' ' + obj.noun
        emit(base, verb, obj, desc, requires ? heat : null)
        if (verb !== 'throw' || tag !== 'portable') continue
        if (obj.burning) emit('throw burning ' + obj.noun, verb, obj, desc)
        if (obj.big) emit('throw big ' + obj.noun, verb, obj, desc)
        // Compose optional transformations before launch, in either order.
        const modifiers = []
        if (!obj.big) modifiers.push('big')
        if (heat && !obj.burning) modifiers.push('burning')
        const combine = (path, left) => {
          for (const m of left) {
            const mods = [...path, m]
            emit(
              ['throw', ...mods, obj.noun].join(' '),
              verb,
              obj,
              'Combine ' + mods.join(' + ') + ' with a throw',
              mods.includes('burning') ? heat : null,
              mods
            )
            combine(
              mods,
              left.filter((v) => v !== m)
            )
          }
        }
        combine([], modifiers)
      }
    }
    const alias = (phrase, source) => {
      const action = out.get(source)
      if (action) out.set(phrase, action)
    }
    const belt = this.select('belt')[0],
      valve = this.select('valve')[0],
      piston = this.select('piston')[0]
    for (const [noun, verb, command, description, extras] of [
      [
        'magnet',
        'magnetize',
        'activate magnet',
        'Gather metal under the crane',
        [
          'magnetize',
          'magnetize enemy',
          'magnetize magnet',
          'power magnet',
          'spark magnet',
          'turn magnet',
          'call magnet',
        ],
      ],
      [
        'fan',
        'draft',
        'reverse fan',
        'Turn the draft against airborne threats',
        ['push fan', 'turn fan', 'power fan', 'spark fan', 'spin fan', 'start fan'],
      ],
      [
        'coil',
        'arc',
        'charge coil',
        'Discharge through wet machinery',
        [
          'spark coil',
          'overload coil',
          'lightning coil',
          'power coil',
          'turn coil',
          'fire coil',
          'burn coil',
        ],
      ],
    ]) {
      const target = this.select(noun)[0]
      if (!target) continue
      const phrase = this.normalize(command)
      emit(phrase, verb, target, description)
      for (const text of [noun, 'activate ' + noun, ...extras]) alias(this.normalize(text), phrase)
    }
    const assembly = this.select('assembly')[0],
      radio = this.select('radio')[0],
      wreck = this.select('wreck')[0]
    const cable = this.select('cable')[0],
      rotor = this.select('rotor')[0],
      dynamo = this.select('dynamo')[0],
      coolant = this.select('coolant')[0]
    if (cable) {
      emit('break cable', 'disconnect', cable, 'Cut power to the hatch shield')
      for (const v of [
        'kill',
        'jam',
        'clear',
        'shatter',
        'blast',
        'spark',
        'absorb',
        'drop',
        'unplug',
        'disconnect',
        'pull',
        'shoot',
        'cut',
        'slice',
      ])
        alias(this.normalize(v + ' cable'), 'break cable')
      for (const text of [
        'cut power',
        'disconnect power',
        'kill power',
        'unplug assembly',
        'disconnect assembly',
      ])
        alias(this.normalize(text), 'break cable')
    }
    if (rotor) {
      emit('jam rotor', 'seize', rotor, 'Lock the exposed drive')
      for (const v of ['freeze', 'break', 'shatter', 'clear']) alias(v + ' rotor', 'jam rotor')
      if (!belt) alias('jam gears', 'jam rotor')
    }
    if (coolant) {
      emit('vent coolant', 'leak', coolant, 'Flood the winding with coolant')
      for (const v of ['break', 'pour', 'shatter', 'drop']) alias(v + ' coolant', 'vent coolant')
    }
    if (dynamo) {
      emit('spark dynamo', 'short', dynamo, 'Short a wet dynamo')
      for (const v of ['overload', 'lightning', 'rush', 'throw', 'power'])
        alias(v + ' dynamo', 'spark dynamo')
    }
    if (assembly) {
      emit('break assembly', 'shutdown', assembly, 'Stop production and destroy the printer')
      for (const v of [
        'kill',
        'jam',
        'clear',
        'close',
        'shatter',
        'blast',
        'disable',
        'overload',
        'spark',
        'shutdown',
      ])
        alias(v + ' assembly', 'break assembly')
    }
    if (radio) {
      emit('hack drone', 'hackDrone', radio, 'Recruit a flying machine')
      emit('hack bot', 'hack', radio, 'Turn the nearest machine against its own line')
      for (const v of ['hack radio', 'hack enemy', 'hack', 'activate radio', 'use radio'])
        alias(this.normalize(v), 'hack bot')
    }
    if (wreck) emit('weld scrap', 'weld', wreck, 'Convert a fallen machine into a ward')
    if (valve?.hydraulic && piston) {
      emit('close valve', 'seal', valve, 'Force the remaining steam into the press')
      alias('jam valve', 'close valve')
    }
    if (belt) {
      emit('reverse belt', 'backdrive', belt, 'Reverse the conveyor')
      emit('jam gears', 'jam', belt, 'Seize the drive and pin grounded machines')
      for (const text of ['clear belt', 'jam belt', 'break gears', 'clear gears', 'freeze gears'])
        alias(text, 'jam gears')
    }
    if (valve) {
      emit('vent steam', 'vent', valve, 'Ground drones and soak the line')
      for (const text of [
        'steam',
        'vent valve',
        'drop steam',
        'call steam',
        'turn valve',
        'steam valve',
      ])
        alias(text, 'vent steam')
    }
    if (piston) {
      emit('slam piston', 'slam', piston, 'Crush a cluster of grounded machines')
      for (const text of ['piston', 'drop piston', 'call piston']) alias(text, 'slam piston')
    }
    if (held) alias('drop', 'drop ' + held.noun)
    alias('feed', 'feed enemy')
    alias('feed berry', 'feed enemy')
    alias('overload', 'overload battery')
    alias('ring', 'ring bell')
    alias('play', 'play flute')
    alias('absorb fire', 'absorb wings')
    alias('absorb moth', 'absorb wings')
    alias('harvest fire', 'absorb wings')
    alias('absorb spores', 'harvest spores')
    alias('harvest cap', 'harvest spores')
    alias('grow spores', 'grow seeds')
    alias('plant seeds', 'grow seeds')
    alias('plant spores', 'grow seeds')
    alias('eat spores', 'eat seeds')
    alias('burn roots', 'burn vines')
    alias('break snail', 'break shell')
    alias('shatter shell', 'break shell')
    alias('rush crystal', 'spark crystal')
    alias('grow shield', 'grow crystal')
    alias('lightning crystal', 'spark crystal')
    if (this.select('sun').some((s) => !s.dry)) emit('call rain', 'rain', null, 'Summon a storm')
    alias('fan ash', 'scatter ash')
    alias('rain', 'call rain')
    alias('call sun', 'clear rain')
    alias('sun', 'clear rain')
    alias('freeze enemy', 'freeze rain')
    alias('freeze', out.has('freeze rain') ? 'freeze rain' : 'freeze orb')
    alias('shatter freeze', 'shatter enemy')
    alias('shatter frozen enemy', 'shatter enemy')
    if (!out.has('pour barrel') && out.has('pour drum')) alias('pour barrel', 'pour drum')
    alias('pour oil', 'pour barrel')
    alias('oil enemy', 'pour barrel')
    alias('oil', 'pour barrel')
    alias('burn oil', 'burn enemy')
    alias('lightning', 'lightning rain')
    alias('lightning enemy', 'lightning')
    alias('call lightning', 'lightning')

    for (const branch of ['fan', 'piston', 'magnet']) {
      const node = this.select(branch)[0]
      if (node?.shared) {
        const source = this.normalize(
          branch === 'fan' ? 'reverse fan' : branch === 'magnet' ? 'activate magnet' : 'slam piston'
        )
        for (const v of ['route power to ', 'power ', 'route '])
          alias(this.normalize(v + branch), source)
      }
    }
    if (incoming) {
      alias('reflect ' + incoming, 'reflect orb')
      alias('absorb ' + incoming, 'absorb orb')
    }
    alias('reflect', out.has('reflect orb') ? 'reflect orb' : 'reflect rush')
    recipeCache.set(this, { incoming, options: out })
    return out
  }
  // A carried forest item keeps its own name. Otherwise familiar commands
  // bind to its local counterpart, including a projectile being returned.
  localNoun(word, payload) {
    const base = canonical.get(word) || word
    const local = { stone: 'scrap', barrel: 'drum', fire: 'burner' }[base]
    if (base === 'gears' && payload === 'scrap') return 'scrap'
    if (word === 'drum' && (payload === 'drum' || this.index.get('drum')?.size)) return 'drum'
    if (
      local &&
      (payload === local || (!this.index.get(base)?.size && this.index.get(local)?.size))
    )
      return local
    return base
  }
  normalize(str, explicitAim = false) {
    if (
      /^(shoot|spark|zap|hit|strike|pierce) (?:the )?(heart|core|weak spot|weak point)$/i.test(
        str.trim()
      )
    )
      return 'spark at heart'
    // Resolve the incoming object before 'shoot' becomes the throw alias.
    // An explicit enemy destination still means launch a ground object.
    const shot = str
      .toLowerCase()
      .trim()
      .match(/^(shoot|zap|spark)(?:\s+(?:at\s+)?(?:the\s+)?(?:incoming\s+)?([a-z]+))?[.!?]*$/)
    if (shot && !explicitAim) {
      const incoming = this.select('orb')[0]
      const noun = this.localNoun(shot[2], incoming?.payload)
      if (
        noun === 'orb' ||
        (incoming && noun && noun === incoming.payload) ||
        (incoming && shot[1] === 'shoot' && !shot[2])
      )
        return 'shoot orb'
    }
    const aim = str
      .trim()
      .toLowerCase()
      .split(/\s+(?:at|toward|towards|into)\s+/)
    if (aim.length > 1) {
      const target = aim
        .slice(1)
        .join(' at ')
        .replace(/^(?:the|a|an)\s+/, '')
        .replace(/[^a-z -]/g, '')
        .trim()
      return this.normalize(aim[0], true) + ' at ' + target
    }
    if (
      /^shoot (?:the )?(?:assembly(?: line)?|printer|factory|replicator|hatch)$/i.test(str.trim())
    )
      return 'spark assembly'
    const tokens = str
      .replace(/^pick[ -]?up /i, 'take ')
      .replace(/^put down /i, 'drop ')
      .replace(/^(?:give|offer|feed) (?:the )?(?:fruit|berry|apple) to /i, 'feed ')
      .replace(/^pick (?!spores|mushroom)/i, 'take ')
      .toLowerCase()
      .replace(/[^a-z -]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((word) => !['the', 'a', 'an', 'at', 'my', 'their', 'please'].includes(word))
    // Normalize common constructions without enumerating every possible noun.
    const normalized = tokens
      .join(' ')
      .replace(/(?:assembly|production) line/g, 'assembly')
      .replace(/^shut down /, 'clear ')
      .replace(/convey[oe]r belt/g, 'belt')
      .replace(/\b(?:scrap metal|metal scrap|scrap gear|steel gear)\b/g, 'scrap')
      .replace(/\b(?:oil|fuel) drum\b/g, 'drum')
      .replace(/\b(?:gas|industrial) burner\b/g, 'burner')
      .replace(/^set (.+) (?:on fire|ablaze|alight)$/, 'burn $1')
      .replace(/^set fire to (.+)$/, 'burn $1')
      .replace(/^turn (.+) (?:back|around)$/, 'reflect $1')
      .replace(/^send (.+) back$/, 'reflect $1')
      .replace(/^blow up (.+)$/, 'blast $1')
      .replace(/^blow (.+) up$/, 'blast $1')
      .replace(/^make (.+) (?:big|bigger|giant|huge)$/, 'grow $1')
      .replace(/^make it rain$/, 'call rain')
      .replace(/^bring out sun$/, 'clear rain')
      .replace(/^put out (?:rain|storm)$/, 'clear rain')
      .replace(/^hit (.+) with (.+)$/, '$2 $1')
      .replace(/^(?:pour|spill|splash|dump) (?:oil|tar) (?:on|over) .+$/, 'pour barrel')
      .replace(/^(?:coat|soak|drench) .+ (?:in|with) (?:oil|tar)$/, 'pour barrel')
    // With no projectile named, shoot is the basic panic cast.
    if (normalized === 'shoot') return 'spark'
    if (/^(break|crack|smash|shatter|crush) shell$/.test(normalized)) return 'break shell'
    if (normalized === 'charge crystal') return 'spark crystal'
    const words = normalized.split(' ').map((w) => canonical.get(w) || w)
    if (this.index.has('dynamo') && / (dynamo|generator|capacitor)$/.test(normalized))
      words[words.length - 1] = 'dynamo'
    if (words.length > 1) {
      const last = words.length - 1
      const noun = this.localNoun(
        normalized.split(' ')[last],
        ['absorb', 'reflect'].includes(words[0]) ? this.select('orb')[0]?.payload : null
      )
      if (noun === 'gears' && ['throw', 'take', 'drop', 'grow', 'shatter'].includes(words[0]))
        words[last] = 'scrap'
      else if (['scrap', 'drum', 'burner'].includes(noun)) words[last] = noun
    }
    if (words.join(' ') === 'reflect belt') return 'reverse belt'
    // Infusion is distinct from launching a projectile.
    if (
      words.length === 2 &&
      ['fire', 'burning'].includes(words[0]) &&
      ['barrel', 'drum', 'wood', 'enemy'].includes(words[1])
    )
      words[0] = 'burn'
    if (words.length > 1 && words.at(-1) !== 'fire') {
      for (let i = 0; i < words.length - 1; i++) if (words[i] === 'fire') words[i] = 'burning'
      if (['big', 'burning'].includes(words[0])) words.unshift('throw')
    }
    if (words.length === 1 && words[0] === 'absorb') words.push('orb')
    if (words.length === 1 && words[0] === 'push') words.push('enemy')
    return words.join(' ')
  }
  unavailable(str) {
    return this.failure(str).message
  }
  failure(str) {
    const command = str
      .trim()
      .toLowerCase()
      .replace(/^pick[ -]?up$/, 'take')
    const [base, aim] = this.normalize(command).split(' at ')
    const reason = this.missingRequirement(base)
    if (reason) return { message: reason }
    const options = this.choices()
    const action = options.get(base)
    if (action && aim !== undefined) {
      if (!aim) return { message: 'Aim at what?' }
      if (!aimed(action, 'nearest')) return { message: 'That spell cannot be aimed' }
      return { message: 'Unknown target “' + aim + '”', unknown: true }
    }
    const [verb, ...args] = base.split(' ')
    const raw =
      str
        .toLowerCase()
        .trim()
        .split(/\s+(?:at|toward|towards|into)\s+/)[0]
        .match(/[a-z-]+/g) || []
    const first = raw[0] || ''
    const noun = args.at(-1)
    const name = raw.at(-1) || noun
    const label = first === 'pick' && raw[1] === 'up' ? 'pick up' : first
    const possible =
      (verb === 'reflect' && options.has('reverse belt')) ||
      [...options.keys()].some((s) => s.startsWith(verb + ' '))
    if (!first) return { message: 'Try an action and an object', unknown: true }
    if (verb === 'drop' && !this.select('held').length) return { message: 'Your hands are empty' }
    if (!args.length && Object.hasOwn(materials, verb) && !['fire', 'rain', 'sun'].includes(verb))
      return { message: 'What do you want to do with ' + first + '?' }
    if (
      !possible &&
      !canonical.has(first) &&
      !['shoot', 'plant', 'set', 'pick', 'reverse'].includes(first)
    ) {
      return {
        message:
          noun && Object.hasOwn(materials, noun)
            ? 'Cannot “' + first + '” ' + name + ' · unknown action'
            : 'Unknown action “' + first + '”',
        unknown: true,
      }
    }
    if (!args.length)
      return {
        message: possible
          ? label[0].toUpperCase() + label.slice(1) + ' what?'
          : 'Nothing to ' + label,
      }
    if (verb === 'reflect' && ['orb', 'rush'].includes(noun))
      return { message: noun === 'rush' ? 'Nobody is charging' : 'No incoming projectile' }
    if (noun === 'orb' && ['absorb', 'shoot'].includes(verb))
      return { message: 'No incoming projectile' }
    if (Object.hasOwn(materials, noun)) {
      const objects = this.select(noun)
      if (!objects.length) return { message: 'No ' + name + ' here' }
      if (verb === 'take') {
        if (objects.some((o) => o.held)) return { message: 'Already carrying ' + name }
        if (objects.every((o) => o.burning)) return { message: 'Too hot to pick up' }
      }
      if (verb === 'burn' && objects.every((o) => o.burning)) return { message: 'Already burning' }
      if ((verb === 'burn' || args.includes('burning')) && !this.select('hot').length)
        return { message: 'No flame left to draw from' }
      if (verb === 'grow' && objects.every((o) => o.big)) return { message: 'Already enlarged' }
      if (verb === 'blast' && objects.some((o) => o.noun === 'crystal' && !o.charged))
        return { message: 'The crystal needs a charge' }
    } else if (!this.recognizesWord(noun))
      return { message: 'Unknown object “' + name + '”', unknown: true }
    return { message: 'Cannot ' + label + ' ' + name }
  }
  missingRequirement(base) {
    if (base === 'weld scrap' && !this.select('wreck').length)
      return 'Welding needs wreckage from a fallen machine'
    if (base === 'close valve' && !this.select('piston').length)
      return 'No working press to hold the pressure'
    if (base.startsWith('hack') && !this.select('radio').length) return 'No live radio signal'
    if (this.index.has('assembly') && !this.select('assembly').length && base.endsWith(' assembly'))
      return 'Assembly already offline'
    if (
      this.index.has('shared') &&
      !this.select('shared').length &&
      / (fan|magnet|piston)$/.test(base)
    )
      return 'The shared fuse is spent'

    if (['oil', 'oil enemy', 'pour oil', 'pour barrel', 'pour drum'].includes(base)) {
      const containers = this.select('container')
      if (!containers.length) return 'No oil barrel here'
      if (containers.every((o) => o.burning)) return 'Already lit · stand back'
    }
    if (this.index.has('factory') && /^(?:call )?(?:rain|sun|lightning|freeze)(?: |$)/.test(base))
      return 'No sky in here · look for steam'
    if (/^(feed|ring|play|eat berry)\b/.test(base)) return 'Pick up the right item first'
    if (['rain', 'call rain'].includes(base))
      return this.select('rain').length ? 'Already raining' : 'No moisture left in this clearing'
    if (base === 'shatter enemy' && !this.select('frozen').length)
      return 'Only frozen enemies can shatter'
    if (base === 'freeze enemy' && !this.select('rain').length) return 'Freezing enemies needs rain'
    if (
      ['lightning', 'call lightning', 'lightning enemy', 'lightning rain'].includes(base) &&
      !this.select('rain').length
    )
      return 'Lightning needs a storm'
    if (base === 'burn enemy' && !this.select('hot').length) return 'No flame left to draw from'
  }
  // Vocabulary survives scene changes, including target names like “caster”.
  recognizesWord(word) {
    const key = word.toLowerCase()
    return (
      /^[a-z]+(?:-[a-z]+)*$/.test(key) && (canonical.has(key) || !!aimed({ verb: 'throw' }, key))
    )
  }
  resolve(str) {
    const key = this.normalize(str)
    const [base, aim] = key.split(' at ')
    const options = this.choices()
    const action = options.get(base)
    if (aim && ['spark', 'throw', 'shoot'].includes(base)) {
      if (this.localNoun(aim) === 'cable') return options.get('break cable')
      if (['dynamo', 'generator'].includes(aim)) return options.get('spark dynamo')
    }
    if (
      aim &&
      this.localNoun(aim.replace(/^(assembly|production) line$/, 'assembly')) === 'assembly'
    ) {
      const hatch = options.get('break assembly')
      if (!hatch) return
      if (base === 'spark' || base === 'shoot' || (base === 'throw' && /^shoot /i.test(str)))
        return hatch
      if (
        action?.verb === 'throw' &&
        !action.mods.length &&
        ['scrap', 'drum'].includes(action.target.noun)
      )
        return { ...action, verb: 'sabotage', phrase: key, source: hatch.target }
      return
    }
    if (!action || aim === undefined) return action
    return aimed(action, aim)
  }
}
// Preserve role names before the general noun dictionary collapses them to 'enemy'.
function aimed(action, aim) {
  if (
    !['throw', 'spark', 'lightning', 'pour'].includes(action.verb) &&
    action.phrase !== 'burn enemy'
  )
    return
  const label = aim.replace(/ (enemy|foe|monster|imp|beast)$/, '')
  let selector
  if (['closest', 'nearest', 'front', 'first', 'near', 'closest to me'].includes(label))
    selector = 'nearest'
  else if (['furthest', 'farthest', 'last', 'back', 'rear', 'far'].includes(label))
    selector = 'farthest'
  else if (['caster', 'mage', 'witch', 'sorcerer', 'spellcaster', 'hex'].includes(label))
    selector = 'caster'
  else if (
    ['oak', 'bot', 'drone', 'king', 'moth', 'cap', 'snail', 'mole', 'ghost', 'griffin'].includes(
      canonical.get(label)
    )
  )
    selector = canonical.get(label)
  else if (['heart', 'core', 'weak point', 'weak spot'].includes(label)) selector = 'heart'
  else if (['boss', 'elder', 'thorn elder', 'antlers', 'giant'].includes(label)) selector = 'elder'
  else if (['charging', 'rushing', 'charger'].includes(label)) selector = 'charging'
  else if (
    ['shielded', 'guard', 'armored', 'armoured'].includes(label) ||
    canonical.get(label) === 'shield'
  )
    selector = 'shield'
  else if (['wet', 'frozen', 'oiled'].includes(label)) selector = label
  else if (canonical.get(label) === 'enemy') selector = 'nearest'
  if (!selector) return
  return { ...action, aim: selector, phrase: action.phrase + ' at ' + selector }
}
function selectFoe(foes, aim) {
  const visible = foes.filter((f) => f.x <= 1450 && f.hp > 0).sort((a, b) => a.x - b.x)
  if (aim === 'farthest') return visible.at(-1)
  return visible.find((f) => {
    switch (aim) {
      case 'oak':
      case 'bot':
      case 'drone':
      case 'king':
      case 'mole':
      case 'ghost':
      case 'griffin':
      case 'cap':
      case 'moth':
      case 'snail':
        return f.role === aim
      case 'nearest':
        return true
      case 'shield':
        return f.guard
      case 'caster':
        return f.role === 'drone' || f.role === 'hex' || f.role === 'ghost' || f.boss
      case 'heart':
        return f.boss && !f.guard
      case 'elder':
        return f.boss || f.role === 'king'
      case 'charging':
        return f.dash || f.windup > 0
      case 'wet':
        return f.wet > 0
      case 'oiled':
        return f.oil
      case 'frozen':
        return f.frozen
    }
  })
}
if (typeof module !== 'undefined') module.exports = SpellGraph

// Bounded Damerau-Levenshtein neighborhood. Never guess between two outcomes.
function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false
  let i = 0
  while (a[i] === b[i]) i++
  if (a.length !== b.length)
    return a.slice(i + +(a.length > b.length)) === b.slice(i + +(b.length > a.length))
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  )
}
SpellGraph.prototype.repair = function (input) {
  const [key, aim] = this.normalize(input).split(' at '),
    choices = this.choices()
  const hits = [...new Set(choices.values())].filter((c) => oneEdit(key, c.phrase))
  if (hits.length !== 1) return null
  return aim === undefined ? hits[0] : aimed(hits[0], aim) || null
}
