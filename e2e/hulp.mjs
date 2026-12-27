import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
export const { chromium } = createRequire(import.meta.url)('playwright')

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }

/** Kleine webserver waarvan de map kan wisselen, om een update na te bootsen. */
export async function serve(dir) {
  const state = { dir, hits: 0 }
  const server = createServer((req, res) => {
    state.hits++
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')
    const file = join(state.dir, path === '/' ? 'index.html' : path)
    if (!existsSync(file)) { res.writeHead(404).end(); return }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(readFileSync(file))
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return { state, url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }
}

export function assert(ok, message) {
  if (!ok) throw new Error(message)
}

let failed = 0
export async function check(name, fn) {
  try {
    await fn()
    console.log(`goed  ${name}`)
  } catch (error) {
    failed++
    console.log(`FOUT  ${name}\n      ${String(error?.stack ?? error).split('\n').slice(0, 12).join('\n      ')}`)
  }
}
export const result = () => { console.log(failed ? `\n${failed} controles mislukt` : '\nAlles goed'); return failed ? 1 : 0 }

export const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' })
export const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', deviceScaleFactor: 1 }

/** Leest de opslag rechtstreeks, buiten de app om. */
export const stored = (page, store) => page.evaluate((name) => new Promise((resolve, reject) => {
  const open = indexedDB.open('setboek')
  open.onerror = () => reject(open.error)
  open.onsuccess = () => {
    const req = open.result.transaction(name).objectStore(name).getAll()
    req.onsuccess = () => { open.result.close(); resolve(req.result) }
  }
}), store)
