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

await check('geen fouten in de browser', async () => assert(errors.length === 0, errors.join('\n')))
await page.screenshot({ path: process.env.FOTO ?? '/dev/null', type: 'png' }).catch(() => {})
await browser.close()
web.close()
process.exit(result())
