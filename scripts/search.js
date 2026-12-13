// Plan with real scene states, then measure each strategy again as a player
// would execute it. The heuristic is only for allocating search effort.
function score(r) {
  const progress = (0.55 * r.damage) / r.initial + (0.45 * r.kills) / r.enemies
  const cost = r.keys + 4 * r.spent
  return (
    60 * progress +
    14 * Math.min(1, (progress * 22) / Math.max(1, cost)) +
    15 * Number(r.win) +
    2 * r.low -
    0.18 * cost
  )
}

function key(node) {
  const s = node.state
  // Approximate transpositions. Keep meaningful timing differences, target
  // identities, airborne shots, weather, stance and usable materials.
  const bucket = (x) => Math.round(x * 4)
  const foes = s.foes.map((f) => [
    f.role,
    f.rotor,
    f.dynamo,
    f.leaking,
    f.act,
    bucket(f.eclipse || 0),
    f.hp,
    f.flurry?.index,
    f.flurry?.delays,
    f.flurry?.remaining,
    f.enraged,
    Math.round(f.x / 45),
    f.guard,
    f.brace,
    f.oil,
    f.frozen,
    f.spent,
    f.dash,
    f.rushed,
    f.entering,
    f.waiting,
    f.undermined,
    bucket(f.clamped || 0),
    f.magnetized,
    f.printed,
    f.tripped,
    bucket(f.stumble || 0),
    f.reversed,
    s.foes.indexOf(f.lastCollision),
    bucket(f.root),
    bucket(f.windResist || 0),
    bucket(f.windup),
    bucket(Math.max(0, f.wet)),
    bucket(Math.max(0, f.slow)),
    Math.round(f.recoil / 40),
  ])
  const items = [...s.graph.nodes.values()]
    .map((o) => [
      o.noun,
      o.held,
      o.big,
      o.burning,
      o.fuse && bucket((1 - o.fuse.t) * o.fuse.duration),
      o.charged,
      o.shard,
      o.wreck,
      o.stolen,
      s.foes.indexOf(o.owner),
    ])
    .sort()
  const shots = s.shots.map((o) => [
    o.verb,
    o.heart,
    o.sprite,
    o.damage,
    o.element,
    o.big,
    o.area,
    o.flight,
    s.foes.indexOf(o.locked),
  ])
  return JSON.stringify([
    foes,
    s.progress.opening?.active ? bucket(s.progress.opening.age) : null,
    items,
    shots,
    s.progress.plant && [
      s.progress.plant.floor,
      bucket(s.progress.plant.ascent || 0),
      s.progress.plant.projectile?.t,
      s.progress.plant.armed,
      s.progress.plant.pressurized,
      s.progress.plant.branch,
      bucket(s.progress.plant.cycle),
      s.progress.plant.ally?.rounds,
      bucket(s.progress.plant.ally?.wait || 0),
      bucket(s.progress.plant.reverse),
      bucket(s.progress.plant.jam),
      s.progress.plant.press?.t,
      bucket(s.progress.plant.fan),
      s.progress.plant.lift?.t,
      s.progress.plant.returning?.t,
    ],
    s.life,
    bucket(s.progress.safe),
    bucket(s.progress.breath),
    s.knownCombos.map(([name]) => name).sort(),
    s.progress.mana,
    Math.floor(s.progress.sparks * 20),
    s.streak % 3,
    s.chain,
    s.lastVerb,
    s.moisture,
    s.crystalWard,
    s.grooveIndex,
    Math.round((s.musicTime % 0.5) * 8),
    bucket(s.weatherClock),
    bucket(s.orbTimer),
    s.orb?.payload,
    s.foes.indexOf(s.orb?.caster),
    Math.round(s.orb?.x / 50),
  ])
}
function novelty(n) {
  const s = n.state
  return [
    s.lastVerb,
    ...[...s.graph.nodes.values()]
      .map((o) => o.noun + (o.burning ? '*' : '') + (o.big ? '+' : '') + (o.charged ? '!' : ''))
      .sort(),
  ].join('/')
}
function diverse(nodes, limit, group) {
  const picked = [],
    seen = new Set()
  for (const n of nodes) {
    if (picked.length >= limit) break
    const id = group(n)
    if (!seen.has(id)) {
      seen.add(id)
      picked.push(n)
    }
  }
  return picked
}
function search(sim, { wave, variant = 0, seed = 1, wpm = 60, width = 12, depth = 5 }) {
  let frontier = [sim.root(wave, variant, seed)],
    expanded = 0,
    merged = 0,
    ticks = 0
  const candidates = new Map(),
    setups = []
  function keep(n) {
    const path = n.path
    const period = path.findIndex((_, i) => i > 0 && path.every((x, j) => path[j % i] === x))
    const actions = period > 0 ? path.slice(0, period) : path
    const id = actions.join(',')
    const value = score(n)
    if ((candidates.get(id)?.value ?? -Infinity) < value)
      candidates.set(id, { loop: actions, value, wave, damage: n.damage, kills: n.kills })
  }
  for (let d = 0; d < depth && frontier.length; d++) {
    const layer = new Map()
    for (const n of frontier) {
      const step = sim.expand(n, wpm)
      ticks += step.ticks
      for (const child of step.children) {
        expanded++
        if (!d) for (const next of child.unlocks) setups.push([...child.path, next])
        const id = key(child),
          prior = layer.get(id)
        if (prior) merged++
        if (!prior || score(child) > score(prior)) layer.set(id, child)
      }
    }
    const rows = [...layer.values()].sort((a, b) => score(b) - score(a))
    // Preserve partial solutions, including damage gated by one last ward.
    for (const row of diverse(rows, 12, (r) => r.path[0])) keep(row)
    for (const row of diverse(
      rows.filter((r) => r.damage > 0 && !r.spent),
      5,
      novelty
    ))
      keep(row)
    const live = rows.filter((r) => !r.win && r.life)
    const best = live.slice(0, Math.floor(width / 2))
    const features = new Set(best.map(novelty))
    const explore = diverse(
      live.filter((r) => !features.has(novelty(r))),
      width - best.length,
      novelty
    )
    frontier = [...new Set([...best, ...explore, ...live])].slice(0, width)
  }
  return {
    setups,
    candidates: [...candidates.values()].sort((a, b) => b.value - a.value),
    expanded,
    merged,
    ticks,
  }
}

function validate(sim, loop, { seed = 1, wpm = 60, guard = false } = {}) {
  const speeds = [...new Set([Math.max(10, wpm - 20), wpm, Math.min(200, wpm + 20)])]
  const trials = []
  for (const speed of speeds)
    for (let variant = 0; variant < 3; variant++) {
      for (let wave = 1; wave <= sim.waveCount; wave++)
        trials.push(sim.run(loop, { wpm: speed, variant, wave, seed: seed + variant, guard }))
    }
  const sum = (fn) => trials.reduce((n, r) => n + Number(fn(r)), 0)
  return {
    loop,
    guard,
    wins: sum((t) => t.win),
    perfect: sum((t) => t.win && t.low === 5),
    total: trials.length,
    damage: sum((t) => t.damage) / sum((t) => t.initial),
    kills: sum((t) => t.kills) / sum((t) => t.enemies),
    keys: sum((t) => t.keys),
    spent: sum((t) => t.spent),
    score: sum(score) / trials.length,
    trials,
  }
}
module.exports = { search, score, validate, diverse }
