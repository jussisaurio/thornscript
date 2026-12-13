const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const script = fs.readFileSync(require.resolve('../src/intermission.js'), 'utf8')

for (const mode of ['saved', 'blocked', 'all unlocked', 'spectator']) {
  test('one confirmation leaves the Elder intermission with storage ' + mode, () => {
    let saved = mode === 'all unlocked' ? JSON.stringify(['recall', 'retort', 'sustain']) : '[]'
    let continued = 0
    function element() {
      return {
        children: [],
        replaceChildren() {
          this.children = []
        },
        append(child) {
          this.children.push(child)
        },
        showModal() {
          this.open = true
        },
        close() {
          this.open = false
        },
        click() {
          if (!this.disabled) this.onclick()
        },
        querySelectorAll() {
          return []
        },
        focus() {},
        scrollIntoView() {},
        setAttribute() {},
      }
    }
    const elements = {}
    const $ = (id) => (elements[id] ??= element())
    const state = vm.createContext({
      $,
      spectator: mode === 'spectator',
      window: {
        localStorage: {
          getItem: () => saved,
          setItem(key, value) {
            if (mode === 'blocked') throw Error('Storage disabled')
            saved = value
          },
        },
      },
      document: { createElement: element },
      performance: { now: () => 0 },
      track: { volume: 0.22 },
      input: element(),
      progress: { combos: new Set() },
      typing: { average: 50 },
      bestStreak: 2,
      kills: 30,
      casts: 55,
      secondsPerBeat: () => 0.5,
      note() {},
      syncMusic() {},
      tell() {},
      advance() {
        continued++
      },
    })
    vm.runInContext(script + ';showIntermission(advance,spectator)', state)
    const next = $('nextWorld')
    if (mode !== 'all unlocked') {
      next.click()
      assert.equal(continued, 0)
      $('gifts').children[0].click()
    }
    next.click()
    assert.equal(continued, 1)
    assert.equal($('intermission').open, false)
    assert.equal(state.track.volume, 0.22)
    assert.ok(vm.runInContext("unlocked.has('recall')", state))
    assert.equal(JSON.parse(saved).includes('recall'), mode !== 'blocked' && mode !== 'spectator')
    next.onclick()
    assert.equal(continued, 1)
  })
}
