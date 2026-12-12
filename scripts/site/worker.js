// Cache only fingerprinted files in this deployment. Never cache navigation,
// saves or another project on the same github.io origin.
const assets = new Set(ASSET_URLS.map((file) => new URL(file, self.registration.scope).href))
const cacheName = 'thornscript:' + self.registration.scope
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      for (const request of await cache.keys())
        if (!assets.has(request.url)) await cache.delete(request)
      await self.clients.claim()
    })()
  )
})
async function rangeResponse(response, header) {
  const range = /^bytes=(\d+)-(\d*)$/.exec(header)
  if (!range) return response
  // Preserve streaming and seeking on a cold play, without buffering a song
  // before the first note. Cached seeks are sliced from the full response.
  const length = Number(response.headers.get('Content-Length'))
  if (header === 'bytes=0-' && length > 0 && !response.headers.has('Content-Encoding')) {
    return new Response(response.body, {
      status: 206,
      headers: {
        'Content-Type': response.headers.get('Content-Type'),
        'Accept-Ranges': 'bytes',
        'Content-Length': String(length),
        'Content-Range': 'bytes 0-' + (length - 1) + '/' + length,
      },
    })
  }
  const body = await response.blob()
  const start = Number(range[1]),
    end = range[2] ? Math.min(Number(range[2]), body.size - 1) : body.size - 1
  if (start > end)
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + body.size } })
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': body.type,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + body.size,
    },
  })
}
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !assets.has(request.url)) return
  const range = request.headers.get('range')
  const result = (async () => {
    const cache = await caches.open(cacheName).catch(() => null)
    const hit = await cache?.match(request.url).catch(() => null)
    if (hit) return { response: range ? await rangeResponse(hit, range) : hit }
    // Fetch a complete, cacheable track even when the player opens at byte 0.
    const response = await fetch(request.url, { cache: 'force-cache' })
    const saved =
      cache && response.status === 200
        ? cache.put(request.url, response.clone()).catch(() => {})
        : null
    return {
      response: range && response.ok ? await rangeResponse(response, range) : response,
      saved,
    }
  })()
  event.respondWith(result.then((r) => r.response))
  event.waitUntil(result.then((r) => r.saved))
})
