// Enemy seconds per real second. Keep music, physics and player effects on real time.
const defaultEnemySpeed = 0.9
const dashSpeed = 790

function readEnemySpeed(search) {
  const value = Number(new URLSearchParams(search).get('enemySpeed'))
  return value >= 0.5 && value <= 1.5 ? value : defaultEnemySpeed
}

const enemySpeed = globalThis.window?.location
  ? readEnemySpeed(window.location.search)
  : defaultEnemySpeed

function orbFlight(stage, caster) {
  return (stage.flight ?? (caster.enraged ? 2.7 : 3.7)) / enemySpeed
}
