const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

test('spectating is opt-in and types one character at a time around pauses', () => {
  const keys = []
  const state = vm.createContext({
    URLSearchParams,
    window: { location: { search: '?bot=60' } },
    document: {},
    panel: {},
    progress: {},
    phase: 'playing',
    life: 5,
    camera: 0,
    zoom: 1,
    orb: null,
    heckle: null,
    foes: [{ x: 900, hp: 3 }],
    graph: { resolve: () => ({}) },
    refresh() {},
    $: () => ({}),
    Math: { random: () => 0.5 },
    InputEvent: class {},
    input: {
      value: '',
      dispatchEvent() {
        keys.push(this.value)
      },
    },
    submitSpell() {
      keys.push('Enter')
    },
  })
  const run = (source) => vm.runInContext(source, state)
  for (const name of ['players', 'spectator'])
    run(fs.readFileSync(require.resolve('../src/' + name + '.js'), 'utf8'))
  for (const query of ['', '?wave=crown', '?bot=0', '?bot=no'])
    assert.equal(run('spectatorFromQuery("' + query + '")'), null)
  run("chooseSpell=()=> 'zap';spectator.reset()")
  const frames = (n) => run('for(let i=0;i<' + n + ';i++)spectator.advance(1/60)')
  frames(65)
  assert.deepEqual(keys, ['z'])
  state.panel.open = true
  state.mode = 'pause'
  frames(300)
  assert.deepEqual(keys, ['z'])
  state.panel.open = false
  frames(36)
  assert.deepEqual(keys, ['z', 'za', 'zap', 'Enter'])
  frames(63)
  assert.equal(keys.at(-1), 'z')
  state.foes[0].x = 1560
  frames(240)
  assert.equal(state.input.value, '')
  assert.equal(keys.length, 5)
  state.foes[0].x = 900
  state.foes[0].flurry = { remaining: 3 }
  frames(120)
  assert.equal(keys.length, 5)
  state.foes[0].flurry = null
  for (let i = 0; i < 180 && keys.at(-1) !== 'Enter'; i++) frames(1)
  assert.deepEqual(keys.slice(5), ['z', 'za', 'zap', 'Enter'])
})
