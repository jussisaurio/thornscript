// Optional development dependency. See docs/PERFORMANCE.md.
const { chromium } = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const { createSimulator } = require('./simulator')
const base = new URL(process.env.GAME_URL || 'http://127.0.0.1:4182/')
const captures = process.env.CAPTURES
const args = process.argv.slice(2)
const sweep = args.includes('--sweep')
const stress = args.includes('--stress')
const retina = args.includes('--retina') || stress
const stagesById = createSimulator().stages
const waves = sweep ? stagesById.map((s) => s.id) : args.filter((s) => !s.startsWith('--'))
if (!waves.length) waves.push('crown')
if (captures) fs.mkdirSync(captures, { recursive: true })

async function measure(browser, wave) {
  if (!/^[a-z0-9]+$/.test(wave)) throw Error('Invalid wave')
  const page = await browser.newPage({
    viewport: retina ? { width: 1600, height: 900 } : { width: 1366, height: 768 },
    deviceScaleFactor: retina ? 2 : 1,
    serviceWorkers: 'block',
  })
  // Compare the same assets and browser with an archived source checkout.
  if (process.env.BASELINE) {
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== base.origin) return route.continue()
      const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
      if (!/^(index\.html|src\/[a-z]+\.js)$/.test(name)) return route.continue()
      return route.fulfill({ path: path.join(process.env.BASELINE, name) })
    })
  }
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  const throttle = retina || sweep ? 1 : 4
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  const url = new URL(base)
  url.searchParams.set('profile', '1')
  url.searchParams.set('wave', wave)
  if (!stress) url.searchParams.set('bot', '90')
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.locator('#play').click({ timeout: 8000 })
  await page.waitForFunction(() => window.thornPerf?.report().frames >= 5, null, { timeout: 8000 })
  await page.waitForTimeout(sweep && wave !== 'whisperwood' ? 450 : 3000)
  const expected = stagesById.find((s) => s.id === wave)?.name
  if (!expected || (await page.locator('#place').textContent()) !== expected)
    throw Error('Wrong stage: ' + wave)
  const result = { wave, throttle }
  if (stress) {
    // Source build only. Force the worst overlapping status effects and
    // synchronously flush each draw. Do not mix this with animation timings.
    result.flushMs = await page.evaluate(async () => {
      window.requestAnimationFrame = () => 0
      await new Promise((resolve) => setTimeout(resolve, 200))
      if (typeof draw !== 'function' || stages[level].id !== 'crown')
        throw Error('Use source Crown')
      if (typeof setSceneScale === 'function') {
        setSceneScale(nativeScale)
        compactScene = false
      }
      progress.plant.steam = 1
      for (const f of foes) {
        f.wet = 2
        f.slow = 1
      }
      const times = []
      for (let i = 0; i < 24; i++) {
        time += 1 / 60
        musicTime += 1 / 60
        const start = performance.now()
        draw()
        ctx.getImageData(0, 0, 1, 1)
        if (i >= 4) times.push(performance.now() - start)
      }
      times.sort((a, b) => a - b)
      return { p50: times[9], p95: times[18] }
    })
  } else if (!sweep) {
    await page.waitForFunction(() => thornPerf.castCount > 0, null, { timeout: 12000 })
    await page.evaluate(() => thornPerf.reset())
    const duration = Number(process.env.DURATION_MS || 20000)
    await page.waitForTimeout(duration)
    result.timings = await page.evaluate(() => thornPerf.report())
    const { frames, fps } = result.timings
    if (!fps || (frames < 600 && (frames * 1000) / fps < duration * 0.8))
      throw Error(wave + ' insufficient active play time ' + JSON.stringify(result.timings))
  }
  result.scene = await page.evaluate(() => {
    const canvas = document.getElementById('scene')
    const pen = canvas.getContext('2d')
    const colors = new Set()
    for (let i = 1; i < 8; i++) {
      const rgba = pen.getImageData((canvas.width * i) / 8, canvas.height * 0.58, 1, 1).data
      colors.add(rgba.join(','))
    }
    if (colors.size < 3) throw Error('Blank or uniform scene')
    return [canvas.width, canvas.height]
  })
  if (captures)
    await page.screenshot({ path: path.join(captures, wave + '.jpg'), quality: 92, scale: 'css' })
  await page.close()
  if (errors.length) throw Error(wave + ' ' + errors.join(', '))
  console.log(JSON.stringify(result))
}
async function main() {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH })
  try {
    for (const wave of waves) await measure(browser, wave)
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
