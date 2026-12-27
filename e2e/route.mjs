import { assert, button, check, chromium, phone, result, serve, stored } from './hulp.mjs'

const web = await serve('dist')
const browser = await chromium.launch()
const context = await browser.newContext(phone)
context.setDefaultTimeout(5000)
let page = await context.newPage()
const errors = []
const watch = (p) => { p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())) }
watch(page)

const setKg = async (value) => { await page.getByLabel('Gewicht', { exact: true }).fill(value); await page.keyboard.press('Enter') }
const finishSet = async (n) => { await button(page, `Set ${n} klaar`).tap(); await page.waitForTimeout(750) }
const openWorkout = async () => (await stored(page, 'workouts')).find((w) => w.finishedAt === null)

await check('eerste start: schema kiezen', async () => {
  await page.goto(web.url)
  await button(page, /4 dagen boven en onder/).tap()
  await button(page, 'Start Boven A').waitFor()
})

await check('na één bezoek werkt de app zonder internet', async () => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await button(page, 'Start Boven A').tap()
  await page.getByRole('heading', { name: 'Chest press' }).waitFor()
})

await check('82,5 kg wordt precies bewaard en dubbel tikken geeft één set', async () => {
  assert(await button(page, /Vul eerst je kilo/).isDisabled(), 'zonder gewicht mag je niet opslaan')
  await setKg('82,5')
  await page.getByLabel('Herhalingen', { exact: true }).fill('9')
  await button(page, 'Set 1 klaar').dblclick()
  await page.waitForTimeout(800)
  const w = await openWorkout()
  assert(w.entries[0].sets.length === 1, `verwacht 1 set, kreeg ${w.entries[0].sets.length}`)
  assert(w.entries[0].sets[0].kg === 82.5 && w.entries[0].sets[0].reps === 9, JSON.stringify(w.entries[0].sets))
})

await check('app sluiten tijdens een set: verder waar je was', async () => {
  await button(page, 'Herhalingen: 1 minder').tap()
  await page.waitForTimeout(150)
  await page.close()
  page = await context.newPage()
  watch(page)
  await page.goto(web.url)
  await button(page, 'Verder met Boven A').tap()
  await page.getByRole('heading', { name: 'Set 2 van 2' }).waitFor()
  assert((await page.getByLabel('Herhalingen', { exact: true }).inputValue()) === '8', 'de halve set is kwijt')
  assert(await page.getByRole('button', { name: /^Rust, nog/ }).isVisible(), 'de timer is weg')
})

await check('afronden en de vorige keer terugzien', async () => {
  await button(page, 'Herhalingen: 1 meer').tap()
  await finishSet(2)
  await button(page, /^Oefening 1 van 6/).tap()
  await button(page, 'Training afronden').tap()
  await button(page, 'Afronden').tap()
  await page.waitForFunction(() => location.hash.includes('klaar'))
  await page.goto(`${web.url}#/`)
  await button(page, /^Boven A/).tap()
  await page.getByText('82,5 kg × 9, 9').waitFor()
  assert((await page.getByLabel('Gewicht', { exact: true }).inputValue()) === '82,5', 'vorige waarden staan niet klaar')
})

await check('de volgende keer staat het juiste advies er en neem ik het zelf over', async () => {
  await page.getByText('Probeer 85 kg').waitFor()
  await page.getByText('Je haalde in alle sets 9 of meer. Begin weer bij 5.').waitFor()
  await button(page, 'Gebruik 85 kg').tap()
  assert((await page.getByLabel('Gewicht', { exact: true }).inputValue()) === '85', 'advies niet overgenomen')
  assert((await page.getByLabel('Herhalingen', { exact: true }).inputValue()) === '5', 'begint niet onderaan')
})

await check('opwarmsets staan klaar en tellen niet als werkset', async () => {
  await page.getByRole('switch', { name: 'Opwarmset' }).tap()
  await page.getByText(/Warm op met 42,5 kg, 6 tot 8 keer/).waitFor()
  await button(page, 'Opwarmset klaar').tap()
  await page.waitForTimeout(750)
  await page.getByText(/Warm op met 62,5 kg, 2 tot 3 keer/).waitFor()
  await button(page, 'Opwarmset klaar').tap()
  await page.waitForTimeout(750)
  await page.getByRole('heading', { name: 'Set 1 van 2' }).waitFor()
  assert((await page.getByLabel('Gewicht', { exact: true }).inputValue()) === '85', 'werkgewicht kwijt na opwarmen')
})

await check('pijn aanvinken vervangt het advies', async () => {
  await page.getByRole('switch', { name: 'Pijn' }).tap()
  await page.getByText(/Stop met deze oefening als het pijn doet/).waitFor()
  assert(await button(page, /^Gebruik/).count() === 0, 'er staat nog een gewichtsvoorstel')
  await page.getByRole('switch', { name: 'Pijn' }).tap()
})

await check('vervangen, overslaan, toevoegen en notitie', async () => {
  await button(page, 'Opties voor deze oefening').tap()
  await page.getByLabel('Notitie').fill('Stoel op 4')
  await button(page, 'Sluiten').tap()
  await button(page, /^Oefening 1 van 6/).tap()
  await button(page, /^Brede row/).tap()
  await button(page, 'Opties voor deze oefening').tap()
  await button(page, 'Oefening vervangen').tap()
  await button(page, 'Smalle row').tap()
  await page.getByRole('heading', { name: 'Smalle row' }).waitFor()
  await button(page, 'Opties voor deze oefening').tap()
  await button(page, 'Oefening overslaan').tap()
  await page.getByRole('heading', { name: 'Shoulder press' }).waitFor()
  await button(page, /^Oefening 3 van 6/).tap()
  await button(page, 'Oefening toevoegen').tap()
  await button(page, 'Dips').tap()
  await page.getByRole('heading', { name: 'Dips' }).waitFor()
  const w = await openWorkout()
  assert(w.entries.length === 7 && w.entries[0].note === 'Stoel op 4' && w.entries[1].skipped, JSON.stringify(w.entries.map((e) => [e.exercise.name, e.skipped, e.note])))
  await button(page, 'Set 1 klaar').tap()
})

await check('per oefening zie je op het lichaam welke spieren je traint', async () => {
  const shown = (kind) => page.locator(`main .body .spier.${kind}`).evaluateAll((els) => [...new Set(els.map((e) => e.dataset.spier))].sort().join())
  await page.goto(`${web.url}#/`)
  await page.goto(`${web.url}#/oefening/lat-pulldown`)
  await page.getByText('Brede rugspier', { exact: true }).waitFor()
  assert(await shown('hoofd') === 'lat' && await shown('hulp') === 'biceps,bovenrug,onderarm', `${await shown('hoofd')} / ${await shown('hulp')}`)
  await page.getByRole('heading', { name: 'Zo voer je hem goed uit' }).waitFor()
  await page.getByText(/Je hangt ver achterover/).waitFor()
  await button(page, 'Terug').tap()
  await page.waitForFunction(() => location.hash === '#/')
})

await check('op een spier tikken toont de oefeningen, en de getrainde spier is gekleurd', async () => {
  await page.goto(`${web.url}#/voortgang`)
  const chest = page.locator('main .body [data-spier=borst]')
  assert(/stap-1/.test(await chest.getAttribute('class')), 'borst is niet gekleurd na de training')
  const box = await chest.boundingBox()
  await page.touchscreen.tap(box.x + box.width * 0.25, box.y + box.height / 2)
  await page.getByRole('heading', { name: 'Vooral getraind met' }).waitFor()
  await button(page, 'Chest press').tap()
  await page.getByRole('heading', { name: 'Verloop' }).waitFor()
})

await check('geen fouten in de browser', async () => assert(errors.length === 0, errors.join('\n')))
await page.screenshot({ path: process.env.FOTO ?? '/dev/null', type: 'png' }).catch(() => {})
await browser.close()
web.close()
process.exit(result())
