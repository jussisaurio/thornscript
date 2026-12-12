// Each encounter introduces a resource before it appears in a mixed group.
const stages = [
  {
    name: 'The Whisperwood',
    items: [
      ['stone', 445],
      ['fire', 650],
      ['barrel', 842],
    ],
    pack: [
      [1040, 2, 130],
      [1310, 4, 108, 'guard'],
      [1910, 3, 155],
    ],
  },
  {
    name: 'Stormbridge',
    wet: true,
    items: [
      ['stone', 345],
      ['barrel', 531],
      ['stone', 688],
      ['fire', 865],
    ],
    pack: [
      [990, 4, 115, 'guard'],
      [1270, 3, 121, 'hex'],
      [1710, 3, 178],
      [2060, 4, 153, 'guard'],
    ],
  },
  {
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
      [2160, 3, 150, 'hex'],
    ],
  },
  {
    name: 'The Glass Trail',
    items: [
      ['stone', 390],
      ['barrel', 605],
      ['fire', 809],
    ],
    pack: [
      [935, 6, 70, 'snail'],
      [1300, 4, 111, 'guard'],
      [1900, 5, 143, 'moth'],
    ],
  },
  {
    name: 'The Tangled Vale',
    items: [
      ['barrel', 355],
      ['stone', 572],
      ['barrel', 828],
    ],
    pack: [
      [960, 4, 101, 'moth'],
      [1300, 5, 81, 'cap'],
      [1630, 4, 155],
      [2050, 5, 125, 'guard'],
      [2460, 4, 140, 'moth'],
    ],
  },
  {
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
      [1750, 4, 165],
      [2090, 5, 115, 'cap'],
      [2370, 5, 137, 'guard'],
    ],
  },
  {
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
      [1950, 5, 80, 'guard'],
    ],
  },
  {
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
      [1760, 6, 90, 'snail'],
      [2110, 4, 109, 'cap'],
      [2390, 4, 136, 'hex'],
    ],
  },
]
const waves = stages.map((s) => s.pack),
  clearings = stages.map((s) => s.items)
const species = { moth: 'Ember Moth', cap: 'Mooncap', snail: 'Glassback' }
const parts = { moth: 'wings', cap: 'spores', snail: 'shell' }
let crystalWard = false,
  furthest = 0,
  waveKills = 0,
  waveCasts = 0
const journal = new Map()
function combo(name, recipe) {
  if (journal.has(name)) return
  journal.set(name, recipe)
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
  if (f.role === 'mole' && f.x < 1100 && !f.rushed) {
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
