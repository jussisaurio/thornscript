// Publish only the game. Keep source art and the dependency-free dev server intact.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { transformSync } = require('esbuild')
const root = path.resolve(__dirname, '..')
process.chdir(root)
const read = (file) => fs.readFileSync(file, 'utf8')
const write = (file, data) => fs.writeFileSync(path.join('dist', file), data)
const files = {}
const publish = (name, data, ext = path.extname(name)) => {
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 16)
  const url = 'assets/' + path.parse(name).name + '.' + hash + ext
  write(url, data)
  files[name] = url
  return url
}
const minify = (source, loader = 'js') =>
  transformSync(source, {
    loader,
    minify: true,
    target: 'es2022',
    ...(loader === 'js' ? { format: 'iife' } : {}),
  }).code
const convert = (bin, args) => execFileSync(bin, args, { maxBuffer: 24 * 1024 * 1024 })
fs.rmSync('dist', { recursive: true, force: true })
fs.mkdirSync('dist/assets', { recursive: true })
const { assets } = require('./simulator').createSimulator()
for (const file of assets) {
  const original = fs.readFileSync(file)
  if (file.endsWith('.mp3')) {
    publish(file, original)
    const opus = convert('ffmpeg', [
      '-loglevel',
      'error',
      '-i',
      file,
      '-map',
      '0:a:0',
      '-map_metadata',
      '-1',
      '-c:a',
      'libopus',
      '-b:a',
      '128k',
      '-vbr',
      'constrained',
      '-fflags',
      '+bitexact',
      '-flags:a',
      '+bitexact',
      '-f',
      'ogg',
      'pipe:1',
    ])
    publish(file.replace('.mp3', '.ogg'), opus)
  } else {
    // Atlas coordinates are in source pixels. Only resize single props.
    const resize = /\/(stone|fire|barrel)\.webp$/.test(file) ? ['-resize', '240', '0'] : []
    const webp = convert('cwebp', [
      '-quiet',
      '-q',
      file.endsWith('.png') ? '86' : '81',
      '-m',
      '5',
      '-alpha_q',
      '85',
      ...resize,
      file,
      '-o',
      '-',
    ])
    publish(file, webp.length < original.length ? webp : original, '.webp')
  }
}
let html = read('index.html')
const pattern = /<script src="(src\/[^"]+\.js)"><\/script>/g
const code = Array.from(html.matchAll(pattern), (m) => read(m[1])).join('\n;\n')
// The simulator imports individual files via CommonJS. In a browser the
// scripts share one scope and the guarded Node exports must stay inactive.
const game = publish(
  'game.js',
  minify('window.thornAssets=' + JSON.stringify(files) + ';\n(function(module){' + code + '\n})()')
)
const css = read('style.css').replace(/art\/[\w.-]+/g, (file) => {
  if (!files[file]) throw new Error('Unpublished CSS asset ' + file)
  return path.basename(files[file])
})
const style = publish('style.css', minify(css, 'css'))
const boot = minify(read('scripts/site/boot.js').replace('GAME_URL', JSON.stringify(game)))
html = html
  .replace('href="style.css"', 'href="' + style + '"')
  .replace(pattern, '')
  .replace(/\s*<\/body>/, () => '<script>' + boot + '</script></body>')
write('index.html', html)
write(
  'sw.js',
  minify(read('scripts/site/worker.js').replace('ASSET_URLS', JSON.stringify(Object.values(files))))
)
write(
  '_headers',
  '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n'
)
for (const ext of ['webp', 'ogg', 'mp3', 'js', 'css']) {
  const bytes = Object.values(files)
    .filter((f) => f.endsWith('.' + ext))
    .reduce((sum, f) => sum + fs.statSync('dist/' + f).size, 0)
  console.log(ext, Math.round(bytes / 1024) + ' KiB')
}
