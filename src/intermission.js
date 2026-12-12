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
function showIntermission() {
  const view = $('intermission')
  const choices = $('gifts')
  const next = $('nextWorld')
  const prompt = $('giftPrompt')
  const available = Object.keys(legacies).filter((id) => !unlocked.has(id))
  const previousVolume = track.volume
  track.volume = previousVolume * 0.38
  let pick = null,
    claimed = false
  $('scoreline').innerHTML = [
    [kills, 'Defeated'],
    [casts, 'Spells cast'],
    [progress.combos.size, 'Combos'],
    [bestStreak, 'Best streak'],
    [typing.average, 'Avg WPM'],
  ]
    .map(([n, label]) => '<div><strong>' + n + '</strong>' + label + '</div>')
    .join('')
  const line = progress.comeback
  const best = [...progress.combos].slice(-3)
  $('highlight').textContent = line
    ? 'Best comeback   “' + line + '”'
    : best.length
      ? 'Set list   ✦   ' + best.join('   ·   ')
      : 'The Thorn Throne stands empty.'
  prompt.textContent = available.length ? 'Choose a permanent perk' : 'All permanent perks unlocked'
  $('saveNote').textContent = available.length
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
      if (claimed) return
      pick = id
      for (const b of choices.children) b.setAttribute('aria-pressed', String(b === button))
      next.disabled = false
      note([523, 659, 784][i], 0.32, 0.055)
    }
    choices.append(button)
  }
  next.onclick = () => {
    if (!view.open || next.disabled) return
    if (pick && !claimed) {
      claimed = true
      if (!unlockLegacy(pick)) {
        $('saveNote').textContent =
          'Storage is unavailable. Your perk lasts until you reload this page.'
        for (const b of choices.children) b.disabled = true
        return
      }
    }
    view.close()
    track.volume = previousVolume
    input.focus()
    syncMusic()
    note(784, 0.34, 0.06)
  }
  view.oncancel = (e) => e.preventDefault()
  view.showModal()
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
