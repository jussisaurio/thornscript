function createContent(extra = {}) {
  const baseTags = {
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
  const sizes = {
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
  }
  const positions = {
    belt: 1100,
    valve: 405,
    magnet: 725,
    fan: 420,
    coil: 640,
    piston: 965,
    assembly: 1210,
    radio: 535,
  }
  const machineClues = {
    magnet: ['Loose metal jumps toward the *magnet*.', 'Try to *activate* the crane.'],
    fan: ['The *fan* blows straight at you.', 'Can you *reverse* the airflow?'],
    coil: ['A wet wire arcs to the *coil*.', 'Try to *charge* the winding.'],
  }
  const commands = [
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
  ]
  const roles = {
    oak: [],
    moth: ['flying'],
    cap: [],
    snail: [],
    ghost: ['flying', 'caster'],
    bot: ['machine'],
    drone: ['machine', 'flying', 'caster', 'shorts'],
    king: ['machine', 'warded'],
    mole: ['hungry'],
    griffin: ['hungry', 'flying'],
  }
  // Index once at startup. Simulation snapshots only carry the changing graph.

  const materials = { ...baseTags }
  const actors = { ...roles, ...extra.actors }
  for (const [role, traits] of Object.entries(actors))
    if (!Array.isArray(traits)) throw Error('Invalid actor ' + role)
  const words = new Set([
    ...Object.keys(extra.materials || {}),
    ...Object.keys(extra.controls || {}),
  ])
  const controls = Object.fromEntries(Object.entries(positions).map(([name, x]) => [name, { x }]))
  for (const [name, verb, command, description, extras] of commands)
    Object.assign(controls[name], { verb, command, description, extras, clue: machineClues[name] })
  const widths = { ...sizes },
    sprites = {},
    fragments = { scrap: 'scrap', drum: 'scrap', barrel: 'wood' }
  for (const [name, item] of Object.entries(extra.materials || {})) {
    if (Object.hasOwn(materials, name) || !Array.isArray(item.tags) || !(item.size > 0))
      throw Error('Invalid material ' + name)
    materials[name] = item.tags
    widths[name] = item.size
    sprites[name] = item.sprite || 'stone'
    fragments[name] = item.fragments || name
  }
  for (const [name, control] of Object.entries(extra.controls || {})) {
    if (
      Object.hasOwn(materials, name) ||
      !Number.isFinite(control.x) ||
      !control.command ||
      !control.verb ||
      !(control.hit?.damage > 0)
    )
      throw Error('Invalid control ' + name)
    for (const phrase of [control.command, ...(control.extras || [])])
      for (const token of phrase.split(' ')) words.add(token)
    materials[name] = []
    controls[name] = control
  }
  const actions = Object.entries(controls).filter(([, c]) => c.command)
  const clues = Object.fromEntries(
    actions.filter(([, c]) => c.clue).map(([name, c]) => [name, c.clue])
  )
  const reactions = new Map()
  for (const rule of [
    {
      element: 'fire',
      status: 'oil',
      bonus: 3,
      consume: 'oil',
      combo: ['Ignition', 'Oil → ignite a coated foe'],
    },
    ...(extra.reactions || []),
  ]) {
    if (!rule.element || !Number.isFinite(rule.bonus)) throw Error('Invalid reaction')
    if (!reactions.has(rule.element)) reactions.set(rule.element, [])
    reactions.get(rule.element).push(rule)
  }
  return {
    materials,
    words,
    rules,
    sizes: widths,
    sprites,
    fragments,
    controls,
    commands: actions,
    clues,
    actors,
    hungry: Object.keys(actors).filter((role) => actors[role].includes('hungry')),
    has: (noun, trait) => Object.hasOwn(materials, noun) && materials[noun].includes(trait),
    matches(role, trait) {
      return Object.hasOwn(actors, role) && actors[role].includes(trait)
    },
    reaction(element, foe) {
      return reactions
        .get(element)
        ?.find(
          (r) => (!r.trait || this.matches(foe.role, r.trait)) && (!r.status || foe[r.status] > 0)
        )
    },
  }
}
// Add authored packs here. The harness can supply an isolated pack per VM.
const campaignContent = {}
const worldContent = createContent(
  typeof simulationContent === 'undefined' || !simulationContent
    ? campaignContent
    : {
        materials: { ...campaignContent.materials, ...simulationContent.materials },
        actors: { ...campaignContent.actors, ...simulationContent.actors },
        controls: { ...campaignContent.controls, ...simulationContent.controls },
        reactions: [...(campaignContent.reactions || []), ...(simulationContent.reactions || [])],
      }
)
if (typeof module !== 'undefined') module.exports = { createContent, worldContent }
