const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..')

test('the static game has all of its local resources', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  const files = Array.from(html.matchAll(/(?:src|href)="([^"#?]+)/g), (match) => match[1])
  const loaded = new Set()
  for (const file of files) {
    assert.ok(fs.statSync(path.join(root, file)).size > 0, file)
    if (file.endsWith('.js')) {
      assert.ok(!loaded.has(file), 'duplicate script ' + file)
      loaded.add(file)
    }
  }
  assert.ok(loaded.has('src/game.js'))
})

test('all sprite sheets and tracks are present with no unused art files', () => {
  const { assets } = require('../scripts/simulator').createSimulator()
  const shipped = fs.readdirSync(path.join(root, 'art')).filter((name) => !name.startsWith('.'))
  assert.deepEqual([...assets].sort(), shipped.map((name) => 'art/' + name).sort())
  for (const name of assets) assert.ok(fs.statSync(path.join(root, name)).size > 0, name)
})
