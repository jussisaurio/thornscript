// Designer notes travel with the encounter. Keep the rationale out of the player HUD.
const stages = [
  {
    id: 'whisperwood',
    focus: ['start'],
    opening: 12,
    name: 'The Whisperwood',
    why: 'Give a new typist two separate attempts. The first imp stumbles over the scenery and the second arrives late enough to try a different object.',
    quiet: true,
    items: [
      ['stone', 425],
      ['fire', 635],
      ['barrel', 830],
    ],
    pack: [
      [1040, 2, 74],
      [2070, 2, 86],
    ],
  },
  {
    id: 'gate',
    focus: ['shield'],
    opening: 0,
    name: 'The Blue Gate',
    why: 'Give the ward the whole stage. Once its silent guard falls, Old Timber walks in unshielded so the comeback gets a moment of its own.',
    sequential: true,
    quiet: true,
    items: [
      ['stone', 385],
      ['wood', 587],
      ['stone', 792],
    ],
    pack: [
      [1180, 2, 60, 'guard'],
      [1480, 3, 72, 'oak'],
    ],
  },
  {
    id: 'cinders',
    focus: ['cluster', 'oil', 'blaze', 'fuse'],
    opening: 12,
    name: 'Cinder Glade',
    why: 'Three imps march within one splash. A leaking cask between the flame and the pack suggests how to hit all three at once.',
    quiet: true,
    items: [
      ['fire', 419],
      ['barrel', 695],
    ],
    pack: [
      [1000, 2, 54],
      [1110, 2, 57],
      [1220, 3, 60],
    ],
  },
  {
    id: 'echo',
    focus: ['orb', 'return'],
    opening: 10,
    name: 'Echo Crossing',
    why: 'Give the first orb the whole stage and a long flight. Returning it can end the fight, but interception, healing and ordinary attacks work too.',
    quiet: true,
    orbDelay: 1.2,
    flight: 9,
    items: [
      ['stone', 460],
      ['fire', 727],
    ],
    pack: [[1270, 3, 48, 'hex']],
  },
  {
    id: 'crossroads',
    focus: ['rush'],
    opening: 10,
    why: 'Hold the first windup long enough to read its direction. The slow ward behind it gives a reversed charge somewhere to land.',
    name: 'Briar Crossroads',
    rushAt: 690,
    items: [
      ['stone', 445],
      ['fire', 650],
      ['barrel', 842],
    ],
    pack: [
      [1040, 2, 130],
      [1310, 4, 38, 'guard'],
      [1580, 3, 90],
    ],
  },
  {
    id: 'stormbridge',
    focus: ['rain', 'ice'],
    opening: 10,
    why: 'Let rain arc over one exposed imp before the grounded ward and caster arrive.',
    name: 'Stormbridge',
    quiet: true,
    orbDelay: 3,
    flight: 5.2,
    wet: true,
    items: [
      ['stone', 345],
      ['barrel', 531],
      ['stone', 688],
      ['fire', 865],
    ],
    pack: [
      [1070, 3, 58],
      [1580, 4, 79, 'guard'],
      [1840, 3, 72, 'hex'],
    ],
  },
  {
    id: 'ember',
    focus: ['moth', 'stolen'],
    opening: 11,
    why: 'Remove loose fire so players notice the flame on a moth. Rain also grounds the swarm.',
    name: 'Ember Hollow',
    items: [
      ['barrel', 427],
      ['stone', 645],
      ['wood', 832],
    ],
    pack: [
      [1050, 4, 53, 'moth'],
      [1580, 3, 96],
      [1890, 3, 86, 'moth'],
    ],
  },
  {
    id: 'mooncap',
    focus: ['cap', 'seeds', 'vines'],
    opening: 12,
    why: 'A wounded imp draws a visible stream of spores. Leave fire nearby for the stolen seeds.',
    name: 'Mooncap Grove',
    items: [
      ['fire', 393],
      ['wood', 590],
      ['stone', 783],
    ],
    pack: [
      [995, 3, 46],
      [1280, 4, 48, 'cap'],
      [1580, 4, 86, 'guard'],
    ],
  },
  {
    id: 'glass',
    focus: ['snail', 'crystal', 'charged'],
    opening: 13,
    why: 'Let the slow snail lead. Its shell buys time to experiment with crystal before the moth arrives.',
    name: 'The Glass Trail',
    items: [
      ['stone', 390],
      ['barrel', 605],
      ['fire', 809],
    ],
    pack: [
      [935, 6, 39, 'snail'],
      [1580, 4, 96, 'guard'],
      [2010, 4, 84, 'moth'],
    ],
  },
  {
    id: 'vale',
    gusts: true,
    why: 'The moth and healer supply fire and seeds. Wind carries flame into the next enemy, while a storm trades the tailwind for wet targets.',
    name: 'The Tangled Vale',
    items: [
      ['barrel', 355],
      ['stone', 572],
      ['barrel', 828],
    ],
    pack: [
      [960, 4, 101, 'moth'],
      [1300, 5, 81, 'cap'],
      [1960, 4, 136],
      [2150, 5, 112, 'guard'],
    ],
  },
  {
    id: 'thunder',
    why: 'Mix familiar resources in rain. The player must decide whether to spend the storm before the guard arrives.',
    name: 'Thunderfen',
    wet: true,
    items: [
      ['fire', 374],
      ['stone', 561],
      ['barrel', 749],
    ],
    pack: [
      [950, 6, 82, 'snail'],
      [1260, 4, 94, 'hex'],
      [1890, 4, 136],
      [2090, 5, 115, 'cap'],
      [2370, 5, 137, 'guard'],
    ],
  },
  {
    id: 'hollow',
    focus: ['pocket', 'hungry'],
    opening: 13,
    why: 'After the fall, offer a berry before the first digging charge. A friendly mole can undermine the guard.',
    name: 'The Hollow Below',
    realm: 0,
    entrance: 'fall',
    items: [
      ['berry', 365],
      ['stone', 590],
    ],
    pack: [
      [1020, 8, 79, 'mole'],
      [1580, 4, 77, 'guard'],
      [2070, 4, 81, 'mole'],
    ],
  },
  {
    id: 'bells',
    focus: ['pocket', 'bells'],
    opening: 11,
    why: 'Let two slow griffins answer the same bell before the next hungry creature arrives.',
    name: 'Bells Above the Clouds',
    realm: 1,
    entrance: 'lift',
    items: [
      ['bell', 375],
      ['berry', 578],
      ['wood', 790],
    ],
    pack: [
      [1040, 5, 47, 'griffin'],
      [1350, 4, 55, 'griffin'],
      [1580, 5, 73, 'mole'],
    ],
  },
  {
    id: 'recital',
    focus: ['pocket', 'music'],
    opening: 12,
    why: 'The first violinist plays to the flute alone. A later griffin invites a change of instrument.',
    name: 'The Last Recital',
    realm: 2,
    entrance: 'portal',
    items: [
      ['flute', 338],
      ['bell', 517],
      ['stone', 710],
      ['fire', 858],
    ],
    pack: [
      [1050, 6, 44, 'ghost'],
      [1580, 5, 87, 'griffin'],
      [1900, 5, 67, 'ghost'],
    ],
  },
  {
    id: 'elder',
    focus: ['elder', 'heart', 'eclipse'],
    opening: 0,
    why: 'Give the first ward and exposed heart a solo. The first eclipse gets a full bell pickup window before reinforcements join.',
    name: 'The Thorn Throne',
    realm: 3,
    entrance: 'eclipse',
    items: [
      ['fire', 330],
      ['stone', 500],
      ['barrel', 728],
      ['bell', 914],
    ],
    pack: [
      [1270, 54, 51, 'elder'],
      [1580, 4, 105, 'moth'],
      [1760, 6, 77, 'snail'],
      [2140, 4, 100, 'cap'],
      [2430, 4, 123, 'hex'],
    ],
  },
  {
    id: 'ironworks',
    focus: ['drive'],
    opening: 10,
    controls: ['belt'],
    why: 'Refill hearts for the faster track. A boxer on the moving belt invites a reversal. The hovering drone shows what the belt cannot catch.',
    name: 'The Conveyor Hall',
    world: 2,
    realm: 4,
    entrance: 'shutter',
    items: [
      ['battery', 650],
      ['scrap', 500],
      ['drum', 783],
    ],
    pack: [
      [1080, 6, 93, 'bot'],
      [1580, 5, 81, 'drone'],
      [2030, 4, 81, 'bot'],
    ],
  },
  {
    id: 'choir',
    focus: ['press', 'steamworks'],
    opening: 11,
    controls: ['valve', 'piston'],
    why: 'A pressure leak grounds the first drone under the press. Save the usable valve for a second landing.',
    name: 'The Iron Choir',
    world: 2,
    realm: 5,
    entrance: 'fall',
    items: [
      ['drum', 360],
      ['burner', 580],
      ['scrap', 815],
    ],
    pack: [
      [1030, 4, 43, 'drone'],
      [1580, 6, 90, 'bot'],
      [1960, 4, 80, 'drone'],
      [2400, 4, 90, 'bot'],
    ],
  },
  {
    id: 'gantry',
    name: 'The Salvage Crane',
    world: 2,
    realm: 4,
    entrance: 'lift',
    controls: ['magnet'],
    focus: ['magnet'],
    opening: 13,
    why: 'A test pulse lifts loose bolts. One slow boxer gives time to try the magnet before a second pair demonstrates why grouping matters.',
    items: [
      ['scrap', 520],
      ['drum', 750],
    ],
    pack: [
      [1060, 4, 52, 'bot'],
      [1580, 3, 68, 'bot'],
      [1860, 3, 72, 'bot'],
    ],
  },
  {
    id: 'draft',
    name: 'The Wind Tunnel',
    world: 2,
    realm: 4,
    entrance: 'fall',
    controls: ['fan'],
    focus: ['fan'],
    opening: 13,
    orbDelay: 2,
    flight: 9,
    why: 'Ribbon tails and a slow incoming orb travel in the same direction. Reversing the extractor sends both back. A grounded boxer ignores the draft.',
    items: [
      ['scrap', 440],
      ['burner', 660],
    ],
    pack: [
      [1180, 4, 45, 'drone'],
      [1580, 4, 67, 'bot'],
      [1980, 3, 69, 'drone'],
    ],
  },
  {
    id: 'relay',
    name: 'The Switchyard',
    world: 2,
    realm: 5,
    entrance: 'lift',
    controls: ['valve', 'coil'],
    focus: ['coil', 'steamworks'],
    opening: 14,
    why: 'A leaking pipe arcs to the copper winding. The leak wets the first machine. The player can recreate that connection with the valve and a battery.',
    items: [
      ['battery', 470],
      ['scrap', 745],
    ],
    pack: [
      [1130, 5, 45, 'drone'],
      [1580, 5, 69, 'bot'],
      [1760, 4, 76, 'drone'],
    ],
  },
  {
    id: 'sorting',
    name: 'The Sorting Floor',
    world: 2,
    realm: 5,
    entrance: 'fall',
    controls: ['magnet', 'piston', 'fan'],
    why: 'A flying drone can be sent away or pulled down beside a boxer. The same press rewards a tight cluster, with spare parts for a missed timing.',
    items: [
      ['scrap', 410],
      ['drum', 611],
      ['burner', 813],
    ],
    pack: [
      [990, 6, 66, 'bot'],
      [1300, 6, 63, 'drone'],
      [2010, 4, 87, 'bot'],
      [2380, 4, 95, 'drone'],
    ],
  },
  {
    id: 'pressure',
    calm: true,
    name: 'The Manifold',
    world: 2,
    realm: 5,
    entrance: 'fall',
    controls: ['valve', 'piston'],
    hydraulic: true,
    focus: ['pressure', 'boosted'],
    opening: 13,
    why: 'Follow a pulse from the handwheel to the gauge. Two slow walkers fit under one ram. Closing the escape valve doubles its force. Venting still buys time.',
    items: [['scrap', 510]],
    pack: [
      [1060, 7, 43, 'bot'],
      [1180, 7, 46, 'bot'],
    ],
  },
  {
    id: 'split',
    calm: true,
    name: 'The Last Fuse',
    world: 2,
    realm: 4,
    entrance: 'lift',
    controls: ['fan', 'piston'],
    shared: true,
    focus: ['split'],
    opening: 12,
    flight: 9,
    why: 'A single fuse feeds two branches. Let a lone drone fire first so the player can watch the unused branch go dark before the heavy boxer arrives.',
    items: [
      ['scrap', 620],
      ['drum', 790],
    ],
    pack: [
      [1140, 4, 43, 'drone'],
      [1610, 7, 75, 'bot'],
    ],
  },
  {
    id: 'yard',
    calm: true,
    name: 'The Boneyard',
    world: 2,
    realm: 5,
    entrance: 'fall',
    salvage: true,
    controls: [],
    focus: ['weld'],
    opening: 13,
    why: 'Leave the floor bare. A fragile scout becomes the first usable gear. Spend the wreckage on a ward or turn the next robot into ammunition.',
    items: [],
    pack: [
      [1010, 1, 39, 'bot'],
      [1570, 3, 62, 'bot'],
      [1810, 4, 62, 'drone'],
      [2180, 4, 70, 'bot'],
    ],
  },
  {
    id: 'pirate',
    calm: true,
    name: 'Pirate Radio',
    world: 2,
    realm: 4,
    entrance: 'lift',
    controls: ['radio'],
    focus: ['hack'],
    opening: 13,
    why: 'The antenna and one boxer blink in unison. Give the player time to steal its signal. Two later machines give a converted gunner something to shoot.',
    items: [['scrap', 585]],
    pack: [
      [1090, 6, 43, 'bot'],
      [1560, 4, 58, 'drone'],
      [1900, 5, 63, 'bot'],
    ],
  },
  {
    id: 'assembly',
    calm: true,
    name: 'The Replicator',
    world: 2,
    realm: 5,
    entrance: 'fall',
    controls: ['assembly'],
    focus: ['cable', 'assembly'],
    opening: 15,
    why: 'An open hatch prints the same weak boxer again and again. An empty floor is safe but cannot end the wave. The cable feeds the shield even on an empty floor. Cut it to reach the hatch.',
    items: [['scrap', 540]],
    pack: [[1180, 2, 43, 'bot']],
  },
  {
    id: 'dock',
    calm: true,
    name: 'The Loading Dock',
    world: 2,
    realm: 4,
    entrance: 'lift',
    controls: ['assembly', 'magnet'],
    focus: ['haul', 'cable', 'assembly'],
    opening: 12,
    why: 'The crane rail ends at the same hatch. Carry a heavy machine into the printer to wreck both, or dismantle the line and fight its output separately.',
    items: [
      ['drum', 450],
      ['scrap', 680],
    ],
    pack: [
      [1080, 6, 44, 'bot'],
      [1640, 5, 63, 'drone'],
    ],
  },
  {
    id: 'freight',
    name: 'The Freight Elevator',
    world: 2,
    realm: 4,
    entrance: 'lift',
    controls: ['fan'],
    floors: [['fan'], ['valve', 'piston'], ['magnet', 'fan']],
    sequential: true,
    why: 'Three short stops test recognition. The shaft moves only when a floor is clear. Replace the tools in view and bring the split fuse back on the final floor. Keep the player’s carried item and health.',
    items: [
      ['battery', 540],
      ['scrap', 780],
    ],
    pack: [
      [1190, 4, 58, 'drone'],
      [1590, 6, 64, 'bot'],
      [1590, 5, 63, 'drone'],
    ],
  },
  {
    id: 'overtime',
    windup:5.7,
    name: 'The Night Shift',
    world: 2,
    realm: 5,
    entrance: 'fall',
    controls: ['assembly', 'radio', 'valve', 'piston'],
    hydraulic: true,
    salvage: true,
    why: 'Run the printer beside the transmitter. Shut it down immediately for safety or borrow its output for allies and parts. The shared pipe rewards saving the ram for a crowd.',
    items: [['scrap', 660]],
    pack: [
      [930, 5, 67, 'bot'],
      [1290, 5, 59, 'drone'],
      [1840, 7, 74, 'bot'],
      [2120, 6, 79, 'bot'],
    ],
  },
  {
    id: 'crown',
    windup:5.4,
    controls: ['belt', 'valve', 'piston', 'coil'],
    why: 'Two independent systems protect the King. The spinning rotor drives his legs and the dynamo fires on the player. Reuse the press and wet coil, or find the onboard backups if the room is spent.',
    name: 'The Clockwork Crown',
    world: 2,
    realm: 6,
    entrance: 'lift',
    items: [
      ['battery', 375],
      ['scrap', 550],
      ['drum', 729],
      ['burner', 894],
    ],
    pack: [
      [1000, 7, 93, 'bot'],
      [1280, 32, 57, 'king'],
      [1750, 6, 90, 'drone'],
      [2240, 6, 113, 'bot'],
    ],
  },
]
const waves = stages.map((s) => s.pack),
  clearings = stages.map((s) => s.items)
const stageIndex = Object.fromEntries(stages.map((s, i) => [s.id, i]))
const species = { moth: 'Ember Moth', cap: 'Mooncap', snail: 'Glassback' }
const parts = { moth: 'wings', cap: 'spores', snail: 'shell' }
let crystalWard = false,
  furthest = 0,
  waveKills = 0,
  waveCasts = 0
const journal = new Map()
function combo(name, recipe) {
  progress.combos.add(name)
  if (journal.has(name)) return
  journal.set(name, recipe)
  breathingRoom(1.8)
  note(659, 0.23, 0.05)
  note(988, 0.28, 0.05, 988, 0.09)
  tell('✦  ' + name + '  ·  Added to spellbook')
}
function syncParts() {
  for (const role in parts) {
    const noun = parts[role]
    const owner = foes.find((f) => f.role === role && f.hp > 0 && !f.spent && f.x <= 1450)
    const old = graph.nodes.get(graph.index.get(noun)?.values().next().value)
    if (owner === old?.owner) {
      if (old) old.x = owner.x
      continue
    }
    if (old) graph.remove(old)
    if (owner) graph.add(noun, owner.x, { owner })
  }
}
function creatureStep(f, dt) {
  if (f.role === 'drone') {
    const altitude = f.wet > 0 ? 0 : -122 + 16 * Math.sin(beatAt(musicTime) * Math.PI)
    f.y += (altitude - f.y) * (1 - Math.exp(-dt * 8))
  }
  if (f.role === 'griffin' || f.role === 'ghost') {
    const flying = f.role === 'griffin'
    const flight =
      flying && f.wet > 0
        ? 0
        : flying
          ? -96 + 74 * Math.sin(time * 2.35 + f.max)
          : -55 + 21 * Math.sin(time * 3)
    f.y += (flight - f.y) * (1 - Math.exp(-dt * 7))
  }
  if (!f.sniffing && (f.role === 'mole' || f.role === 'bot') && f.x < 1100 && !f.rushed) {
    f.rushed = true
    f.windup = f.windupLength ?? 3.5
  }
  if (f.role === 'moth') {
    const height = f.spent || f.wet > 0 || f.root > 0 ? 0 : -123 + 25 * Math.sin(4 * time + f.max)
    f.y += (height - f.y) * (1 - Math.exp(-dt * 6))
  }
  if (f.role !== 'cap' || f.spent || f.x > 1450) return
  f.pulse -= dt * enemySpeed
  if (f.pulse <= 0) {
    const ally = foes.find((v) => v !== f && !v.flurry && v.x < 1450 && v.hp > 0 && v.hp < v.max)
    if (!ally) return
    f.pulse = 4
    f.cast = 0.6
    ally.hp++
    float(ally.x, ally.y - 137, '+1', '#b2ff77')
    for (let i = 0; i < 20; i++)
      burst(
        f.x + ((ally.x - f.x) * i) / 20,
        -68 - 55 * Math.sin((i * Math.PI) / 20),
        1,
        '#a9ff53',
        44
      )
  }
}
function takePart(o) {
  const f = o.owner
  f.spent = true
  f.slow = 3
  graph.remove(o)
  const loot = { moth: 'fire', cap: 'seeds', snail: 'crystal' }[f.role]
  const x = Math.min(f.x, 1170)
  graph.add(loot, x, { lift: 110 - f.y, falling: true, stolen: true })
  burst(x, -90, 40, { moth: '#ffac38', cap: '#baff74', snail: '#80ffff' }[f.role])
  shove(f, 105)
  float(x, -182, { moth: 'Grounded', cap: 'Healing stolen', snail: 'Exposed' }[f.role])
}
function creatureDamage(f, s, amount) {
  if (f.role === 'moth' && f.spent && s.element === 'fire') amount += 2
  if (f.role === 'moth' && !f.spent) {
    if (s.element === 'fire' && !f.wet) {
      float(f.x, f.y - 120, 'Fireproof')
      return 0
    }
    if (f.wet > 0 || rain) amount += 2
  }
  if (f.role === 'snail' && !f.spent) {
    if (s.sprite === 'stone' || s.verb === 'shatter' || f.frozen) {
      takePart(graph.select('shell').find((o) => o.owner === f) || { owner: f })
    } else {
      float(f.x, -130, 'Armored', cyan)
      return 1
    }
  }
  if (f.role === 'cap' && s.element === 'fire') amount += 3
  return amount
}

// A lesson ends on a clock or when the player clears the foreground.
// Keep reinforcements beyond targeting range until then.
function prepareOpening(stage) {
  progress.opening = null
  if (!stage.opening && stage.id !== 'elder') return
  progress.opening = { active: true, age: 0 }
  const [lead, second] = foes
  for (const f of foes) f.waiting = stage.id !== 'whisperwood' && f.x >= 1450
  if (stage.calm) {
    for (const f of foes) if (!f.waiting) f.rushed = true
  }
  switch (stage.id) {
    case 'crossroads':
      lead.windupLength = 6.5
      break
    case 'mooncap':
      lead.hp--
      lead.rushed = true
      second.pulse = 1.6
      break
    case 'hollow':
      lead.sniffing = true
      break
    case 'gantry':
      lead.rushed = true
      break
    case 'ironworks':
      lead.windupLength = 9
      break
    case 'recital':
    case 'relay':
    case 'choir':
    case 'elder':
      lead.listening = true
      break
  }
}
function stepOpening(dt) {
  const scene = progress.opening
  if (!scene?.active) return
  const stage = stages[level]
  scene.age += dt
  const lead = foes.find((f) => !f.waiting && f.hp > 0)
  if (lead && stage.id === 'elder') {
    // The first exposed heart gets a clear shot even if the player took time to break the ward.
    if (lead.act === 1 && !lead.guard && !scene.exposed) {
      scene.exposed = true
      if (orb) clearOrb()
      orbTimer = Math.max(orbTimer, 5)
    }
    lead.listening = lead.act === 1 && scene.age < 12
    if (lead.act === 1 || (lead.act === 2 && lead.eclipse > 0)) {
      if (lead.act === 2) lead.listening = true
      return
    }
  }
  if (
    lead &&
    scene.age < stage.opening &&
    !(stage.id === 'ironworks' && (progress.plant.reverse > 0 || progress.plant.jam > 0))
  ) {
    if (lead.sniffing && !lead.flurry && !lead.frozen && !lead.reversed && lead.root <= 0) {
      lead.stride += dt * enemySpeed * 2
      lead.x -= dt * enemySpeed * 22
      lead.cast = 0.1
    }
    if (['choir', 'relay'].includes(stage.id) && !scene.vented && scene.age >= 1.25) {
      scene.vented = true
      if (
        lead.role === 'drone' &&
        lead.wet <= 0 &&
        !lead.oil &&
        !lead.flurry &&
        graph.select('valve').length
      ) {
        ventSteam([lead], false)
      }
    }
    return
  }
  scene.active = false
  let first = true
  for (const f of foes) {
    f.listening = false
    f.sniffing = false
    if (!f.waiting) continue
    f.waiting = false
    if (first) {
      f.entering = true
      first = false
    }
  }
}

// Short, wordless connections between objects already present in the scene.
function drawOpening() {
  const scene = progress.opening
  if (!scene?.active) return
  const f = foes.find((v) => !v.waiting && !v.flurry)
  if (!f) return
  const beat = beatAt(musicTime)
  function trail(noun, color, notes = false, back = false) {
    const o = graph.select(noun)[0]
    if (!o || o.burning) return
    for (let i = 0; i < (notes ? 4 : 15); i++) {
      const t = (scene.age * 0.58 + i / (notes ? 4 : 15)) % 1
      const u = back ? 1 - t : t
      const x = o.x + (f.x - 65 - o.x) * u
      const y =
        -(o.held ? 128 : 40) * (1 - u) +
        (f.y - 74) * u -
        62 * Math.sin(Math.PI * u) +
        9 * Math.sin(10 * t + beat * 3)
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.86
      glow(x, y, notes ? 22 : 13, color)
      ctx.fillStyle = color
      if (notes) {
        ctx.font = 'bold 24px Georgia'
        ctx.fillText(i % 2 ? '♪' : '♫', x, y)
      } else ctx.fillRect(x - 2, y - 2, 4, 4)
    }
  }
  ctx.save()
  switch (stages[level].id) {
    case 'cinders': {
      const cask = graph.select('barrel').find((o) => !o.held && !o.burning)
      if (!cask) break
      const x = cask.x + propSize(cask) * 0.42
      const t = (scene.age * 1.6) % 1
      const puddle = Math.min(1, scene.age / 1.6)
      leafOval(x + 42, 0, 50 * puddle, 7 * puddle, 0, '#1f1027')
      leafOval(x + 39, -2, 32 * puddle, 2 * puddle, 0, '#94557b')
      leafOval(x + 10 + t * 10, -39 + 37 * t * t, 5, 7, -0.3, '#20122d')
      leafOval(x + 9 + t * 10, -41 + 37 * t * t, 2, 3, -0.3, '#ffb341')
      break
    }
    case 'hollow':
      trail('berry', '#ff92b3')
      break
    case 'bells':
      trail('bell', '#ffcf59', true)
      break
    case 'recital':
      trail('flute', '#8efaff', true, !graph.select('flute')[0]?.held)
      break
    case 'ember':
      if (!f.spent && f.wet <= 0) trail('barrel', '#ff9632', false, true)
      break
    case 'stormbridge':
      if (rain && f.wet > 0) {
        ctx.strokeStyle = '#acfbff'
        ctx.lineWidth = 3
        ctx.globalAlpha = Math.pow(Math.max(0, Math.cos(beat * Math.PI)), 6)
        ctx.beginPath()
        for (let i = 0; i <= 12; i++)
          ctx.lineTo(f.x + 23 * Math.sin(i * 19.7 + Math.floor(time * 20)), -350 + i * 25)
        ctx.stroke()
        glow(f.x, -80, 98, '#79eaff')
      }
      break
  }
  ctx.restore()
}
