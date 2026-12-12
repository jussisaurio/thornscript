// Give the worker a chance to cache the first play. Never require it to boot.
async function start() {
  const play = document.getElementById('play')
  play.disabled = true
  const worker = navigator.serviceWorker
  if (worker) {
    try {
      const registration = worker.register('./sw.js', { updateViaCache: 'none' })
      if (!worker.controller) {
        const controlled = new Promise((resolve) =>
          worker.addEventListener('controllerchange', resolve, { once: true })
        )
        await Promise.race([
          registration.then(() => controlled),
          new Promise((resolve) => setTimeout(resolve, 900)),
        ])
      } else registration.catch(() => {})
    } catch {
      /* Private browsing can disable service workers. */
    }
  }
  const game = document.createElement('script')
  game.src = GAME_URL
  game.onload = () => {
    play.disabled = false
    play.focus()
  }
  document.body.append(game)
}
start()
