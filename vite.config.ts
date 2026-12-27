import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Alleen eigen bestanden. De browser blokkeert dus elke verbinding met een andere server.
const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:", "font-src 'self'",
  "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ')

/** Maakt sw.js met de lijst van alle bestanden, zodat de app na één bezoek offline werkt. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const hash = createHash('sha256')
        const files: string[] = []
        for (const [name, item] of Object.entries(bundle)) {
          files.push(name)
          hash.update(name).update(item.type === 'chunk' ? item.code : item.source)
        }
        for (const name of readdirSync('public')) {
          files.push(name)
          hash.update(name).update(readFileSync(`public/${name}`))
        }
        const template = readFileSync('src/sw.template.js', 'utf8')
        const source = template
          .replace('__VERSIE__', hash.update(template).digest('hex').slice(0, 12))
          .replace('__BESTANDEN__', JSON.stringify([...new Set(['index.html', ...files])].sort()))
        this.emitFile({ type: 'asset', fileName: 'sw.js', source })
      },
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), offline()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'] },
})
