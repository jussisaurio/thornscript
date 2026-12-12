const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const source = fs.readFileSync(require.resolve('../scripts/site/worker.js'), 'utf8')
function worker() {
  const handlers = {}
  const entries = new Map()
  const scope = 'https://example.test/thornscript/'
  const asset = 'assets/music.1234abcd.ogg'
  let requests = 0
  vm.runInNewContext(source, {
    ASSET_URLS: [asset],
    URL,
    Response,
    self: { registration: { scope }, addEventListener: (name, fn) => (handlers[name] = fn) },
    caches: {
      open: async () => ({
        match: async (url) => entries.get(url)?.clone(),
        put: async (url, data) => entries.set(url, data),
      }),
    },
    fetch: async () => {
      requests++
      return new Response('12345678', {
        headers: { 'Content-Type': 'audio/ogg', 'Content-Length': '8' },
      })
    },
  })
  return {
    requests: () => requests,
    async get(range, file = asset) {
      let result, saved
      const request = new Request(scope + file, { headers: range ? { range } : {} })
      handlers.fetch({ request, respondWith: (r) => (result = r), waitUntil: (p) => (saved = p) })
      await saved
      return result
    },
  }
}
test('release worker streams the first play and serves ranges from the same cached track', async () => {
  const site = worker()
  const first = await site.get('bytes=0-')
  assert.equal(first.status, 206)
  assert.equal(await first.text(), '12345678')
  const seek = await site.get('bytes=2-5')
  assert.equal(seek.headers.get('content-range'), 'bytes 2-5/8')
  assert.equal(await seek.text(), '3456')
  assert.equal((await site.get('bytes=8-')).status, 416)
  assert.equal(await (await site.get()).text(), '12345678')
  assert.equal(site.requests(), 1)
  assert.equal(await site.get(null, 'index.html'), undefined)
  assert.equal(await site.get(null, '../other-app/asset.js'), undefined)
})
