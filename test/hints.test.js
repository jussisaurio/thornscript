const test = require('node:test')
const assert = require('node:assert/strict')
const SpellGraph = require('../src/spells')
const { opportunities, learnedClues, clues } = require('../src/hints')

test('a live threat takes priority and exposes different clues for returned objects', () => {
  const graph = new SpellGraph()
  const scene = { phase: 'playing', graph, foes: [{ x: 1000, guard: true }], rain: true }
  assert.equal(opportunities(scene)[0], 'rain')
  scene.rush = {}
  assert.equal(opportunities(scene)[0], 'rush')
  scene.orb = graph.add('orb', 650)
  assert.equal(opportunities(scene)[0], 'orb')
  assert.ok(
    learnedClues(graph.resolve('absorb'), scene.orb, null, scene.foes, false).includes('orb')
  )
  scene.orb.payload = 'stone'
  assert.equal(opportunities(scene)[0], 'return')
  assert.ok(
    learnedClues(graph.resolve('catch rock'), scene.orb, null, scene.foes, false).includes('return')
  )
  scene.phase = 'walking'
  assert.deepEqual(opportunities(scene), [])
})

test('material clues disappear when their source is spent', () => {
  const graph = new SpellGraph()
  const scene = { phase: 'playing', graph, foes: [], rain: false }
  graph.add('barrel', 450)
  const fire = graph.add('fire', 600)
  assert.ok(opportunities(scene).includes('fuel'))
  graph.remove(fire)
  assert.ok(!opportunities(scene).includes('fuel'))
  graph.add('ash', 600)
  assert.ok(opportunities(scene).includes('ash'))
})

test('each clue highlights exactly one word', () => {
  for (const text of Object.values(clues).flat())
    assert.equal(text.match(/\*\w+\*/g)?.length, 1, text)
})
