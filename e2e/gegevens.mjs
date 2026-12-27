import { existsSync } from 'node:fs'
import { assert, button, check, chromium, download, dump, profile, restore, result, serve, stored, upload } from './hulp.mjs'
import { year } from './jaar.mjs'

const web = await serve('dist')
const browser = await chromium.launch()
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const today = new Date().toLocaleDateString('sv', { timeZone: 'Europe/Amsterdam' })
let full = ''

// Losse onderdelen met elk een eigen testprofiel draaien tegelijk.
await Promise.all([
  (async () => {
    const { open, errors } = await profile(browser, web.url)
    const page = await open('meer')
    await check('een jaar terugzetten, exporteren, wissen en herstellen geeft hetzelfde', async () => {
      const empty = JSON.parse((await download(page, 'Back-up maken')).text)
      await restore(page, year(empty, today))
      const before = await dump(page)
      assert(before.workouts.length === 208, `${before.workouts.length} trainingen`)
      full = (await download(page, 'Back-up maken')).text
      await button(page, 'Alles wissen').tap()
      await page.getByRole('dialog').getByRole('button', { name: 'Alles wissen' }).tap()
      await button(page, /4 dagen boven en onder/).waitFor()
      assert((await stored(page, 'workouts')).length === 0, 'niet alles is gewist')
      await page.goto(`${web.url}#/meer`)
      await restore(page, full)
      const after = await dump(page)
      for (const s of ['exercises', 'programs', 'workouts', 'bodyweights']) assert(same(before[s], after[s]), `${s} verschilt`)
      const clean = (d) => ({ ...d.meta[0].value, lastBackupAt: 0 })
      assert(same(clean(before), clean(after)), 'instellingen verschillen')
    })
    await check('een kapot bestand verandert niets', async () => {
      const before = await dump(page)
      for (const bad of [full.slice(0, -40), 'hallo', full.replace('"reps":7', '"reps":"7"'), '{"format":"iets"}']) {
        await upload(page, bad)
        await page.getByRole('heading', { name: 'Er is niets veranderd' }).waitFor()
        await button(page, 'Begrepen').tap()
      }
      assert(same(before, await dump(page)), 'de gegevens zijn veranderd')
    })
    await check('csv bevat losse sets met komma', async () => {
      const csv = await download(page, 'Losse sets naar CSV')
      assert(csv.name.endsWith('.csv') && csv.text.includes(';22,5;'), csv.text.slice(0, 300))
    })
    await check('een jaar aan trainingen blijft vlot', async () => {
      for (const [path, text] of [['voortgang', 'Werksets per spier'], ['geschiedenis', '208 trainingen'], ['voortgang/chest-press', 'Records']]) {
        const t = Date.now()
        await page.goto(`${web.url}#/${path}`)
        await page.getByText(text).first().waitFor()
        assert(Date.now() - t < 1000, `${path} duurde ${Date.now() - t} ms`)
      }
    })
    await check('zoeken en een oude set verbeteren past het record aan', async () => {
      await page.goto(`${web.url}#/geschiedenis`)
      await page.getByRole('searchbox').fill('chest press boven')
      await page.getByText('52 trainingen').waitFor()
      await button(page, /^Boven A/).first().tap()
      await button(page, /^Set .*wijzigen/).first().tap()
      await page.getByRole('dialog').getByLabel('Gewicht', { exact: true }).fill('152,5')
      await button(page, 'Set bewaren').tap()
      await page.goto(`${web.url}#/voortgang/chest-press`)
      await page.getByText('152,5 kg × ').first().waitFor()
    })
    await check('schema wijzigen verandert oude trainingen niet', async () => {
      const before = await stored(page, 'workouts')
      await page.goto(`${web.url}#/oefeningen/chest-press`)
      await page.getByLabel('Naam').fill('Borstpers')
      await page.getByLabel('Spiergroep').selectOption('Triceps')
      await button(page, 'Oefening bewaren').tap()
      await page.goto(`${web.url}#/schemas/boven-onder-4`)
      await button(page, /^Borstpers/).tap()
      await button(page, 'Uit dit schema halen').tap()
      await page.waitForTimeout(200)
      const changed = (await stored(page, 'exercises')).find((e) => e.id === 'chest-press')
      assert(changed.name === 'Borstpers' && changed.muscle === 'Triceps', `oefening niet gewijzigd: ${JSON.stringify(changed)}`)
      assert(!(await stored(page, 'programs')).find((p) => p.id === 'boven-onder-4').days[0].items.some((i) => i.exerciseId === 'chest-press'), 'schema niet gewijzigd')
      assert(same(before, await stored(page, 'workouts')), 'oude trainingen zijn gewijzigd')
    })
    await check('geen browserfouten (gegevens)', async () => assert(errors.length === 0, errors.join('\n')))
  })(),

  (async () => {
    const { open } = await profile(browser, web.url)
    await check('middernacht tijdens een training en een timer terwijl een andere app open is', async () => {
      const page = await open()
      await page.clock.install({ time: new Date('2026-12-31T23:58:00+01:00') })
      await page.reload()
      await button(page, /2 dagen hele lichaam/).tap()
      await button(page, 'Start Hele lichaam A').tap()
      const kg = page.getByLabel('Gewicht', { exact: true })
      await kg.fill('100')
      await button(page, 'Set 1 klaar').tap()
      await page.getByRole('button', { name: /^Rust, nog 2:00|^Rust, nog 1:59/ }).waitFor()
      await page.clock.fastForward('01:30')
      await page.getByRole('button', { name: /^Rust, nog 0:(30|29|28)/ }).waitFor()
      await page.clock.fastForward('01:00')
      await button(page, 'Rust voorbij').waitFor()
      await button(page, 'Set 2 klaar').tap()
      await page.clock.fastForward('00:02')
      await button(page, /^Oefening 1 van 10/).tap()
      await button(page, 'Training afronden').tap()
      await button(page, 'Afronden').tap()
      await page.getByText('Training bewaard').waitFor()
      const [w] = await stored(page, 'workouts')
      assert(w.date === '2026-12-31', `datum ${w.date}`)
      assert(new Date(w.finishedAt).toISOString().startsWith('2026-12-31T23:0'), 'eindigt niet na middernacht')
      assert(w.entries[0].sets.length === 2, 'niet beide sets bewaard')
      await page.goto(`${web.url}#/voortgang`)
      await page.getByRole('row', { name: /Bovenbenen voor 2/ }).waitFor()
    })
  })(),

  (async () => {
    // Echte oudere build van de eerste mijlpaal, met databaseversie 1.
    const old = process.env.OUDE_BUILD
    if (!old || !existsSync(old)) { console.log('OVERGESLAGEN  update vanaf oude build (zet OUDE_BUILD)'); return }
    const site = await serve(old)
    const { open } = await profile(browser, site.url)
    await check('update van een oudere versie met open training wist niets', async () => {
      let page = await open()
      await button(page, /2 dagen hele lichaam/).tap()
      await button(page, 'Start Hele lichaam A').tap()
      await page.getByLabel('Gewicht', { exact: true }).fill('102,5')
      await button(page, 'Set 1 klaar').tap()
      await page.waitForTimeout(200)
      await page.evaluate(() => navigator.serviceWorker.ready)
      const before = await stored(page, 'workouts')
      assert(before[0].entries[0].sets[0].kg === 102.5, 'oude versie bewaarde niets')
      site.state.dir = 'dist'
      await page.goto('about:blank')
      await page.goto(site.url)
      await Promise.all([page.waitForEvent('load'), button(page, 'Vernieuwen').tap()])
      await button(page, 'Meer').waitFor()
      assert(same(before, await stored(page, 'workouts')), 'trainingen veranderd door update')
      await stored(page, 'bodyweights')
      const exercises = await stored(page, 'exercises')
      assert(exercises.length === 36 && exercises.some((e) => e.id === 'kabel-curl'), `${exercises.length} oefeningen na de update`)
      const day = (await stored(page, 'programs')).find((p) => p.id === 'boven-onder-4').days[3].items.map((i) => i.exerciseId)
      assert(day[0] === 'leg-extension' && day[1] === 'leg-press', `schema niet bijgewerkt: ${day}`)
      await button(page, 'Verder met Hele lichaam A').tap()
      await page.getByRole('heading', { name: 'Set 2 van 2' }).waitFor()
      await page.goto(`${site.url}#/meer`)
      await restore(page, (await download(page, 'Back-up maken')).text)
    })
    site.close()
  })(),

  (async () => {
    const { open } = await profile(browser, web.url, { hasTouch: false, isMobile: false })
    await check('hele set met alleen het toetsenbord', async () => {
      const page = await open()
      const press = async (name) => { const b = button(page, name); await b.focus(); await page.keyboard.press('Enter') }
      await press(/3 dagen hele lichaam/)
      await press('Start Hele lichaam A')
      await page.getByLabel('Gewicht', { exact: true }).focus()
      await page.keyboard.type('60')
      await page.keyboard.press('Enter')
      await press('Set 1 klaar')
      await page.getByRole('heading', { name: 'Set 2 van 2' }).waitFor()
      await press('Opties voor deze oefening')
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      assert(await button(page, 'Opties voor deze oefening').evaluate((b) => b === document.activeElement), 'focus is kwijt na sluiten')
    })
    await check('andere servers worden geblokkeerd', async () => {
      const page = await open()
      const blocked = await page.evaluate(() => fetch('https://example.com/').then(() => false, () => true))
      const csp = await page.evaluate(() => document.querySelector('meta[http-equiv]').content)
      assert(blocked && csp.includes("default-src 'none'"), 'verbinding was mogelijk')
    })
  })(),
])
await browser.close()
web.close()
process.exit(result())
