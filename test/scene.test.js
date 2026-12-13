const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
function renderer() {
  const stack = []
  const pen = {
    filter: 'none',
    save() {
      stack.push(this.filter)
    },
    restore() {
      this.filter = stack.pop()
    },
    drawImage() {
      this.tint = this.filter
    },
  }
  const canvas = { getContext: () => pen }
  const scope = vm.createContext({
    document: { getElementById: () => canvas },
    innerWidth: 1600,
    innerHeight: 900,
    devicePixelRatio: 2,
    images: { robots: { naturalWidth: 1448 } },
    rearLayer: null,
  })
  const run = (script) => vm.runInContext(script, scope)
  for (const name of ['scene', 'realms'])
    run(fs.readFileSync(require.resolve('../src/' + name + '.js'), 'utf8'))
  run('resize()')
  return { run, canvas, pen }
}
test('scene ignores isolated stalls, scales under sustained load and resets between worlds', () => {
  const { run, canvas } = renderer()
  run('checkFrameBudget(900); checkFrameBudget(50); for(let i=0;i<14;i++)checkFrameBudget(16.7)')
  assert.equal(canvas.width, 3200)
  run('for(let i=0;i<180;i++)checkFrameBudget(33)')
  assert.equal(canvas.width, 960)
  assert.equal(run('compactScene'), true)
  run('beginScene(false)')
  assert.equal(canvas.width, 960)
  run('beginScene(true)')
  assert.equal(canvas.width, 3200)
  assert.equal(run('compactScene'), false)
})
test('failed layers and uncached robot filters restore the main drawing state', () => {
  const { run, pen } = renderer()
  assert.throws(() => run('paintLayer({},()=>{throw Error("fault")})'), /fault/)
  assert.equal(run('ctx'), pen)
  run("drawMachine('king',1000,0,240,1,'grayscale(70%)')")
  assert.equal(pen.tint, 'grayscale(70%)')
  assert.equal(pen.filter, 'none')
})
