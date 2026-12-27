// Maakt één los HTML-bestand om de app te bekijken. Niet voor echt gebruik: offline-opslag van
// de app en het beginscherm werken alleen vanaf een webadres.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const assets = readdirSync('dist/assets')
const read = (ext, enc = 'utf8') => readFileSync(`dist/assets/${assets.find((f) => f.endsWith(ext))}`, enc)
const css = read('.css').replace(/url\([^)]*?([^/)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(`dist/assets/${f}`, 'base64')})`)
const js = read('.js').replaceAll('</script', '<\\/script')
const html = readFileSync('dist/index.html', 'utf8')
  .replace(/<meta http-equiv[^>]*>/, `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:" />`)
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*/g, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace('</body>', () => `<script type="module">${js}</script></body>`)
  .replace('<title>Setboek</title>', '<title>Setboek (voorbeeld)</title>')
mkdirSync('voorbeeld', { recursive: true })
writeFileSync('voorbeeld/setboek-voorbeeld.html', html)
console.log(`voorbeeld/setboek-voorbeeld.html, ${Math.round(html.length / 1024)} kB`)
