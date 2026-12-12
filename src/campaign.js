// Designer notes travel with the encounter. Keep the rationale out of the player HUD.
const stages = [
  {
    id: 'whisperwood',
    name: 'The Whisperwood',
    why: 'Give a new typist two separate attempts. The first imp stumbles over the scenery and the second arrives late enough to try a different object.',
    quiet: true,
    items: [
      ['stone', 425],
      ['fire', 635],
      ['barrel', 830],
    ],
    pack: [
      [1040, 2, 94],
      [1860, 2, 95],
    ],
  },
  {
    id: 'gate',
    name: 'The Blue Gate',
    why: 'One slow oak guard isolates the ward. Two stones allow a failed experiment and a follow-up before contact.',
    quiet: true,
    items: [
      ['stone', 385],
      ['wood', 587],
      ['stone', 792],
    ],
    pack: [[1220, 3, 57, 'oak']],
  },
  {
    id: 'cinders',
    name: 'Cinder Glade',
    why: 'Keep three imps within one splash. A barrel beside a flame makes a spectacular discovery possible before anyone rushes.',
    quiet: true,
    items: [
      ['stone', 360],
      ['barrel', 595],
      ['fire', 735],
    ],
    pack: [
      [1000, 2, 70],
      [1190, 2, 74],
      [1380, 3, 78],
    ],
  },
  {
    id: 'echo',
    name: 'Echo Crossing',
    why: 'Give the first orb the whole stage and a long flight. Returning it can end the fight, but interception, healing and ordinary attacks work too.',
    quiet: true,
    orbDelay: 1.2,
    flight: 6,
    items: [
      ['stone', 460],
      ['fire', 727],
    ],
    pack: [[1270, 3, 48, 'hex']],
  },
  {
    id: 'crossroads',
    why: 'Mix the first three lessons with a rush. A charger can break the ward behind it, or a player can aim past it.',
    name: 'Briar Crossroads',
    rushAt: 690,
    items: [
      ['stone', 445],
      ['fire', 650],
      ['barrel', 842],
    ],
    pack: [
      [1040, 2, 130],
      [1310, 4, 88, 'guard'],
      [2040, 3, 122],
    ],
  },
  {
    id: 'stormbridge',
    why: 'Natural rain puts a free storm in reach. Two wards keep lightning from answering everything.',
    name: 'Stormbridge',
    orbDelay: 0.7,
    flight: 5.2,
    wet: true,
    items: [
      ['stone', 345],
      ['barrel', 531],
      ['stone', 688],
      ['fire', 865],
    ],
    pack: [
      [1060, 4, 90, 'guard'],
      [1300, 3, 87, 'hex'],
      [2150, 3, 103, 'guard'],
    ],
  },
  {
    id: 'ember',
    why: 'Remove loose fire so players notice the flame on a moth. Rain also grounds the swarm.',
    name: 'Ember Hollow',
    items: [
      ['barrel', 427],
      ['stone', 645],
      ['wood', 832],
    ],
    pack: [
      [1050, 4, 108, 'moth'],
      [1340, 3, 96],
      [1810, 4, 133, 'moth'],
    ],
  },
  {
    id: 'mooncap',
    why: 'The healer behind the ward rewards looking past the front enemy. Leave fire nearby for the stolen seeds.',
    name: 'Mooncap Grove',
    items: [
      ['fire', 393],
      ['wood', 590],
      ['stone', 783],
    ],
    pack: [
      [995, 5, 92, 'guard'],
      [1280, 4, 66, 'cap'],
      [1730, 4, 128],
      [2420, 3, 134, 'hex'],
    ],
  },
  {
    id: 'glass',
    why: 'Let the slow snail lead. Its shell buys time to experiment with crystal before the moth arrives.',
    name: 'The Glass Trail',
    items: [
      ['stone', 390],
      ['barrel', 605],
      ['fire', 809],
    ],
    pack: [
      [935, 6, 70, 'snail'],
      [2070, 4, 96, 'guard'],
      [2660, 5, 128, 'moth'],
    ],
  },
  {
    id: 'vale',
    why: 'Overlap the moth and healer so stolen fire and seeds can finally meet in the same cast sequence.',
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
    why: 'After the fall, offer a berry before the first digging charge. A friendly mole can undermine the guard.',
    name: 'The Hollow Below',
    realm: 0,
    entrance: 'fall',
    items: [
      ['berry', 365],
      ['stone', 590],
      ['bell', 785],
    ],
    pack: [
      [1020, 8, 79, 'mole'],
      [1350, 4, 77, 'guard'],
      [1910, 5, 106, 'mole'],
    ],
  },
  {
    id: 'bells',
    why: 'Two griffins give the bell a purpose. Waiting for the flock competes with feeding the closer beast.',
    name: 'Bells Above the Clouds',
    realm: 1,
    entrance: 'lift',
    items: [
      ['bell', 375],
      ['berry', 578],
      ['wood', 790],
    ],
    pack: [
      [1040, 7, 92, 'griffin'],
      [1330, 6, 73, 'mole'],
      [1780, 5, 118, 'griffin'],
      [2090, 4, 96, 'hex'],
    ],
  },
  {
    id: 'recital',
    why: 'Put both instruments in reach. The single pocket makes players choose which musician to answer first.',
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
      [980, 8, 54, 'ghost'],
      [1290, 6, 87, 'griffin'],
      [1770, 7, 67, 'ghost'],
      [2140, 4, 75, 'guard'],
    ],
  },
  {
    id: 'elder',
    why: 'Test switching between offense and defense. Restored wards interrupt damage bursts and the bell can stop each eclipse.',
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
      [1030, 4, 105, 'moth'],
      [1270, 54, 51, 'elder'],
      [1760, 6, 77, 'snail'],
      [2140, 4, 100, 'cap'],
      [2430, 4, 123, 'hex'],
    ],
  },
  {
    id: 'ironworks',
    controls: ['belt'],
    why: 'Refill hearts for the faster track. A boxer on the moving belt invites a reversal. The hovering drone shows what the belt cannot catch.',
    name: 'The Assembly Line',
    world: 2,
    realm: 4,
    entrance: 'shutter',
    items: [
      ['battery', 380],
      ['scrap', 572],
      ['drum', 783],
    ],
    pack: [
      [1080, 6, 93, 'bot'],
      [1340, 5, 81, 'drone'],
      [1980, 6, 92, 'bot'],
    ],
  },
  {
    id: 'choir',
    controls: ['valve', 'piston'],
    why: 'Withhold a fresh battery. Steam brings the leading drone down to piston height. A saved cell can short the wet pack.',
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
      [1030, 6, 88, 'drone'],
      [1370, 8, 90, 'bot'],
      [1880, 5, 104, 'drone'],
      [2230, 6, 111, 'bot'],
    ],
  },
  {
    id: 'crown',
    controls: ['belt', 'valve', 'piston'],
    why: 'Combine both production lines. Bunch grounded machines under the press to crack the crown and expose its core.',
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
      [1280, 22, 57, 'king'],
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
  if ((f.role === 'mole' || f.role === 'bot') && f.x < 1100 && !f.rushed) {
    f.rushed = true
    f.windup = 3.5
  }
  if (f.role === 'moth') {
    const height = f.spent || f.wet > 0 || f.root > 0 ? 0 : -123 + 25 * Math.sin(4 * time + f.max)
    f.y += (height - f.y) * (1 - Math.exp(-dt * 6))
  }
  if (f.role !== 'cap' || f.spent || f.x > 1450) return
  f.pulse -= dt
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
