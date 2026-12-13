// The Elder's rewards carry across runs in this browser. Keep them separate
// from the random run perks so they never change the draw pool.
const legacies = {
  recall: ['Perfect Recall', 'Start every wave with at least one Typo Mana.', '♬'],
  retort: ['Mic Drop', 'Deal one extra damage when you type a heckle back.', '♯'],
  sustain: ['Sustain', 'Stay safe for one extra second after losing a heart.', '𝄐'],
}
const legacyKey = 'thornscript.elder.v1'
function readLegacies() {
  try {
    const ids = JSON.parse(window.localStorage.getItem(legacyKey))
    return new Set(
      Array.isArray(ids)
        ? ids.filter((id) => typeof id === 'string' && Object.hasOwn(legacies, id))
        : []
    )
  } catch {
    return new Set()
  }
}
const unlocked = readLegacies()
function unlockLegacy(id) {
  if (!Object.hasOwn(legacies, id) || unlocked.has(id)) return false
  unlocked.add(id)
  try {
    window.localStorage.setItem(legacyKey, JSON.stringify([...unlocked]))
    return true
  } catch {
    return false
  }
}
function legacyList() {
  if (!unlocked.size) return ''
  return (
    '<h3>Permanent perks</h3>' +
    [...unlocked]
      .map((id) => {
        const [title, desc] = legacies[id]
        return '<article><strong>' + title + '</strong><span>' + desc + '</span></article>'
      })
      .join('')
  )
}
function showIntermission(onContinue, spectator = false) {
  const view = $('intermission')
  const choices = $('gifts')
  const next = $('nextWorld')
  const prompt = $('giftPrompt')
  const available = Object.keys(legacies).filter((id) => !unlocked.has(id))
  const previousVolume = track.volume
  track.volume = previousVolume * 0.38
  let pick = null
  const stats = [
    [kills, 'Defeated'],
    [casts, 'Spells cast'],
    [progress.combos.size, 'Combos'],
    [bestStreak, 'Best streak'],
    [typing.average, 'Avg WPM'],
  ]
  $('scoreline').innerHTML = stats
    .map(
      ([n, label]) =>
        '<div><strong aria-hidden="true">0</strong><span class="scoreValue">' +
        n +
        ' </span>' +
        label +
        '</div>'
    )
    .join('')
  const line = progress.comeback
  const best = [...progress.combos].slice(-3)
  $('highlight').textContent = line
    ? 'Best comeback   “' + line + '”'
    : best.length
      ? 'Set list   ✦   ' + best.join('   ·   ')
      : 'The Thorn Throne stands empty.'
  prompt.textContent = available.length ? 'Choose a permanent perk' : 'All permanent perks unlocked'
  $('saveNote').textContent = spectator
    ? 'Spectator run · perks will not be saved.'
    : available.length
      ? 'Yours for this run and future runs in this browser.'
      : 'Your forest perks will carry into the Ironworks.'
  choices.replaceChildren()
  next.disabled = !!available.length
  for (const [i, id] of available.entries()) {
    const [title, desc, icon] = legacies[id]
    const button = document.createElement('button')
    button.innerHTML =
      '<kbd>' +
      (i + 1) +
      '</kbd><span aria-hidden="true">' +
      icon +
      '</span><strong>' +
      title +
      '</strong>' +
      desc
    button.setAttribute('aria-pressed', 'false')
    button.onclick = () => {
      if (!view.open) return
      pick = id
      for (const b of choices.children) b.setAttribute('aria-pressed', String(b === button))
      next.disabled = false
      prompt.textContent = title + ' selected'
      $('saveNote').textContent = 'Press Enter to claim this perk and enter the Ironworks.'
      next.scrollIntoView({ block: 'nearest' })
      note([523, 659, 784][i], 0.32, 0.055)
    }
    choices.append(button)
  }
  next.onclick = () => {
    if (!view.open || next.disabled) return
    next.disabled = true
    // unlockLegacy has already granted the perk in memory if persistence failed.
    const saved = !pick || (spectator ? unlocked.add(pick) : unlockLegacy(pick))
    tally = null
    view.close()
    onContinue()
    if (!saved) tell('Perk active until reload · storage unavailable')
    track.volume = previousVolume
    input.focus()
    syncMusic()
    note(784, 0.34, 0.06)
  }
  view.oncancel = (e) => e.preventDefault()
  view.showModal()
  tally = {
    start: performance.now(),
    beat: secondsPerBeat() * 1000,
    values: stats.map(([n]) => n),
    nodes: $('scoreline').querySelectorAll('strong'),
    reduced: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  }
  updateTally(tally.start)
  if (available.length) $('victoryTitle').focus()
  view.scrollTop = 0
}
function intermissionKey(e) {
  if (e.key === 'Tab') return
  if (e.key === 'Enter' || /^[123]$/.test(e.key)) {
    e.preventDefault()
    if (e.repeat) return
    if (e.key !== 'Enter') {
      const option = $('gifts').children[Number(e.key) - 1]
      option?.click()
      option?.focus()
    } else if (e.target.closest('#gifts button[aria-pressed="false"]')) e.target.click()
    else $('nextWorld').click()
  }
}

let tally = null
function updateTally(now) {
  if (!tally) return
  const { start, beat, values, nodes, reduced } = tally
  const elapsed = (now - start) / beat
  nodes.forEach((node, i) => {
    const t = reduced ? 1 : Math.max(0, Math.min(1, (elapsed - i * 0.35) / 2.5))
    const value = String(t === 1 ? values[i] : Math.floor(values[i] * (1 - (1 - t) ** 3)))
    if (node.textContent !== value) node.textContent = value
    if (t === 1 && !node.classList.contains('landed')) {
      node.classList.add('landed')
      if (!reduced && values[i]) note([294, 370, 440, 587, 740][i], 0.25, 0.029)
    }
  })
  if (reduced || elapsed >= 2.5 + (values.length - 1) * 0.35) tally = null
}
