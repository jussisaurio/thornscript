// The same fallible decision policy as the headless simulator, paced by game frames.
function watchPlayer(player) {
  let turn, text, index, wait, retry, interlude
  const keyTime = 12 / player.wpm
  function reset() {
    turn = null
    text = ''
    index = retry = interlude = 0
    wait = thinkingDelay(player, Math.random)
  }
  function setup() {
    $('play').textContent = 'Watch bot · ' + player.wpm + ' WPM'
    $('enter').textContent = 'Bot · ' + player.wpm
    $('enter').disabled = true
    input.placeholder = 'Thinking…'
  }
  function advance(dt) {
    if (document.hidden) return
    if (panel.open) {
      if (mode === 'lost' && (retry += dt) >= 3) $('retry').click()
      return
    }
    if ($('intermission').open) {
      interlude += dt
      const next = $('nextWorld')
      if (interlude >= 3 && next.disabled) $('gifts').firstElementChild?.click()
      if (interlude >= 5 && !next.disabled) next.click()
      return
    }
    if (phase !== 'playing' || !life) return
    wait -= dt
    if (wait > 0) return
    if (!text) {
      turn = planTurn(player)
      if (!turn) {
        wait += 0.5 + thinkingDelay(player, Math.random)
        return
      }
      text = typeSpell(player, turn.intended, Math.random)
      index = 0
    } else if (!stillRelevant(turn)) {
      input.value = text = ''
      refresh()
      wait += thinkingDelay(player, Math.random)
      return
    } else if (index < text.length) {
      input.value = text.slice(0, ++index)
      input.dispatchEvent(
        new InputEvent('input', { inputType: 'insertText', data: text[index - 1] })
      )
    } else {
      submitSpell()
      text = ''
      wait += thinkingDelay(player, Math.random)
      return
    }
    wait += keyTime
  }
  return { setup, reset, advance }
}
function spectatorFromQuery(search) {
  const value = new URLSearchParams(search).get('bot')
  const profile = profiles.find((p) => String(p.wpm) === value || (value === '1' && p.wpm === 90))
  return profile ? watchPlayer(profile) : null
}
const spectator = window.location ? spectatorFromQuery(window.location.search) : null
