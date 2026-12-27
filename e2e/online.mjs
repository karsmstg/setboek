// Controleert de geplaatste site: node e2e/online.mjs https://adres/
import { assert, button, check, chromium, profile, result, stored } from './hulp.mjs'
const url = process.argv[2]
const server = process.env.HTTPS_PROXY
const browser = await chromium.launch(server ? { proxy: { server } } : {})
const mine = await profile(browser, url)
mine.context.setDefaultTimeout(15000)
const requests = []
mine.context.on('request', (r) => requests.push(`${r.method()} ${r.url()}`))
await check('trainen zonder internet op de echte site', async () => {
  const page = await mine.open()
  await button(page, /2 dagen hele lichaam/).tap()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await mine.context.setOffline(true)
  await page.reload()
  await button(page, 'Start Hele lichaam A').tap()
  await page.getByLabel('Gewicht', { exact: true }).fill('82,5')
  await button(page, 'Set 1 klaar').tap()
  await page.waitForTimeout(300)
  assert((await stored(page, 'workouts'))[0].entries[0].sets[0].kg === 82.5, 'set niet bewaard')
  await mine.context.setOffline(false)
})
await check('een andere bezoeker ziet een lege app', async () => {
  const other = await profile(browser, url)
  other.context.setDefaultTimeout(15000)
  const page = await other.open()
  await button(page, /2 dagen hele lichaam/).waitFor()
  assert((await stored(page, 'workouts')).length === 0, 'er staan trainingen')
})
await check('alleen app-bestanden opgehaald, niets verstuurd', async () => {
  const odd = requests.filter((r) => !r.startsWith(`GET ${url}`) && !r.startsWith('GET data:'))
  assert(requests.length > 0 && odd.length === 0, odd.join('\n'))
})
await browser.close()
process.exit(result())
