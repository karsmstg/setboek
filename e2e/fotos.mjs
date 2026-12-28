// Schermfoto's van elk scherm in licht en donker, met controle op knopgrootte, overloop en contrast.
import { mkdirSync } from 'node:fs'
import { button, chromium, download, profile, restore, result, check, assert, serve } from './hulp.mjs'
import { year } from './jaar.mjs'

mkdirSync('schermfotos', { recursive: true })
const web = await serve('dist')
const browser = await chromium.launch()
const today = new Date().toLocaleDateString('sv', { timeZone: 'Europe/Amsterdam' })

const audit = () => {
  const out = []
  if (document.documentElement.scrollWidth > innerWidth) out.push(`pagina is ${document.documentElement.scrollWidth} breed`)
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgb = (c) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data] }
  const lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const root = document.querySelector('dialog') ?? document
  for (const el of root.querySelectorAll('button, input, select, textarea, summary')) {
    const r = el.getBoundingClientRect()
    if (r.width && r.height < 47.5) out.push(`${Math.round(r.height)} px hoog: ${el.textContent || el.ariaLabel || el.type}`)
  }
  for (const el of root.querySelectorAll('*')) {
    if (el.disabled || el.closest(':disabled') || el.closest('svg') || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
    if (!el.getClientRects().length || el.closest('.sr')) continue
    let bg = el; let color = [0, 0, 0, 0]
    while (bg && color[3] === 0) { color = rgb(getComputedStyle(bg).backgroundColor); bg = bg.parentElement }
    const [a, b] = [lum(rgb(getComputedStyle(el).color)), lum(color)].sort((x, y) => y - x)
    const ratio = (a + 0.05) / (b + 0.05)
    if (ratio < 4.5) out.push(`contrast ${ratio.toFixed(1)}: ${el.textContent.slice(0, 30)}`)
  }
  return out
}

async function run(colorScheme, width) {
  const { open, errors } = await profile(browser, web.url, { colorScheme, viewport: { width, height: 844 }, deviceScaleFactor: 1 })
  const page = await open()
  let n = 0
  await button(page, /^Losse training/).waitFor()
  await check(`de controle zelf werkt ${colorScheme} ${width}`, async () => {
    const tag = await page.evaluateHandle(() => { const b = document.createElement('button'); b.textContent = 'fout'; b.style.cssText = 'min-height:20px;height:20px;color:#888;background:#999;width:2000px;display:block'; document.body.append(b); return b })
    const found = (await page.evaluate(audit)).join()
    assert(/breed/.test(found) && /px hoog/.test(found) && /contrast/.test(found), `niet alles gevonden: ${found}`)
    await tag.evaluate((b) => b.remove())
  })
  const shot = async (name) => {
    await page.waitForTimeout(250)
    await check(`${name} ${colorScheme} ${width}`, async () => {
      const found = await page.evaluate(audit)
      assert(found.length === 0, found.join('\n      '))
    })
    if (width === 390) await page.screenshot({ path: `schermfotos/${String(++n).padStart(2, '0')}-${name}-${colorScheme}.png` })
  }
  await shot('eerste-start')
  for (const p of ['voortgang', 'geschiedenis']) { await page.goto(`${web.url}#/${p}`); await shot(`${p}-leeg`) }
  await page.goto(`${web.url}#/meer`)
  await restore(page, year(JSON.parse((await download(page, 'Back-up maken')).text), today))
  await shot('meer')
  for (const [name, path] of [
    ['begin', ''], ['voortgang', 'voortgang'], ['oefening-voortgang', 'voortgang/chest-press'], ['geschiedenis', 'geschiedenis'], ['schemas', 'schemas'],
    ['schema-wijzigen', 'schemas/boven-onder-4'], ['oefeningen', 'oefeningen'], ['oefening-wijzigen', 'oefeningen/chest-press'], ['gewicht', 'gewicht'],
  ]) { await page.goto(`${web.url}#/${path}`); await shot(name) }
  await page.goto(`${web.url}#/voortgang`)
  await page.locator('.week').scrollIntoViewIfNeeded()
  await page.evaluate(() => document.querySelector('.week').scrollIntoView())
  await shot('voortgang-tabel')
  await page.goto(`${web.url}#/schemas/boven-onder-4`)
  await button(page, /^Chest press/).first().tap()
  await shot('schema-oefening')
  await button(page, 'Vervangen').tap()
  await page.getByLabel('Zoeken').fill('zelfbedacht')
  await shot('oefening-maken')
  await button(page, 'Sluiten').tap()
  await page.goto(`${web.url}#/oefening/lat-pulldown`)
  await shot('oefening-spieren')
  await page.goto(`${web.url}#/voortgang`)
  await page.getByLabel('Tik op een spier of kies hier').selectOption('borst')
  await shot('voortgang-spier')
  await button(page, 'Oefeningen').tap()
  await shot('voortgang-oefeningen')
  await button(page, 'Spieren').tap()
  await button(page, 'Per week').tap()
  await button(page, 'Week eerder').tap()
  await shot('voortgang-week')
  await page.goto(`${web.url}#/geschiedenis`)
  await button(page, /^Onder B/).first().tap()
  await shot('training-verbeteren')
  await page.goto(`${web.url}#/`)
  await button(page, 'Extra focus kiezen').tap()
  await shot('focus-leeg')
  await button(page, 'Armen').tap()
  await button(page, '2').tap()
  await shot('focus-armen')
  await button(page, 'Focus toevoegen').tap()
  await shot('begin-met-focus')
  await button(page, 'Focus: armen').tap()
  await button(page, 'Zonder focus trainen').tap()
  await button(page, 'Start Boven A').tap()
  await shot('trainen-start')
  await button(page, 'Set 1 klaar').tap()
  await shot('trainen-rust')
  await check(`alles in beeld tijdens rust ${colorScheme} ${width}`, async () => {
    const [toggle, foot] = [await page.getByRole('switch', { name: 'Pijn' }).boundingBox(), await page.locator('.train-foot').boundingBox()]
    assert(toggle.y + toggle.height <= foot.y + 1, `Pijn eindigt op ${toggle.y + toggle.height}, voet begint op ${foot.y}`)
  })
  await button(page, 'Spieren en uitvoering van Chest press').tap()
  await shot('trainen-spieren')
  await button(page, 'Sluiten').tap()
  await page.waitForTimeout(250)
  await button(page, 'Opties voor deze oefening').tap()
  await shot('trainen-opties')
  await button(page, 'Rusttijd aanpassen').tap()
  await shot('trainen-rusttijd')
  await button(page, 'Sluiten').tap()
  await button(page, /^Oefening 1 van/).tap()
  await shot('trainen-lijst')
  await button(page, /^Brede row/).tap()
  await button(page, 'Eerst opwarmen').tap()
  await shot('trainen-opwarmen')
  await button(page, 'Naar werkset').tap()
  await page.getByRole('switch', { name: 'Pijn' }).tap()
  await shot('trainen-pijn')
  await button(page, 'Set 1 klaar').tap()
  await page.waitForTimeout(750)
  await button(page, 'Set 2 klaar').tap()
  await shot('trainen-klaar')
  await button(page, /^Oefening 2 van/).tap()
  await button(page, 'Training afronden').tap()
  await button(page, 'Afronden').tap()
  await page.getByText('Training bewaard').waitFor()
  await shot('afgerond')
  await check(`geen browserfouten ${colorScheme} ${width}`, async () => assert(errors.length === 0, errors.join('\n')))
}
await Promise.all([run('light', 390), run('dark', 390), run('light', 340)])
await browser.close()
web.close()
process.exit(result())
