// Run "node scripts/vocabulary.js" on macOS to find related English words.
// Review the suggestions in context before adding to vocabulary.js.
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const { lexicon, reviewed } = require('../src/vocabulary')
const known = new Set(
  Object.entries({ ...lexicon }).flatMap(([key, value]) => [
    key,
    ...value.split(' '),
    ...(reviewed[key] || '').split(' '),
  ])
)
const input = JSON.stringify(lexicon)
const result = JSON.parse(
  execFileSync(
    'swift',
    [
      '-module-cache-path',
      path.join(require('node:os').tmpdir(), 'thornscript-swift'),
      path.join(__dirname, 'neighbors.swift'),
    ],
    { input }
  )
)
for (const [intent, scores] of Object.entries(result).sort()) {
  const ranked = Object.keys(scores)
    .filter((w) => !known.has(w))
    .sort((a, b) => scores[b] - scores[a] || a.localeCompare(b))
  console.log(intent, ranked.slice(0, 30).join(' '))
}
