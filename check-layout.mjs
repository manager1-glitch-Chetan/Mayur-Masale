import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'

const edge = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
if (!existsSync(edge)) throw new Error('Set EDGE_PATH to an installed Edge executable.')
const server = await createServer({ server: { host: '127.0.0.1', port: 5179, strictPort: true } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ executablePath: edge, headless: true })
  mkdirSync('test-results', { recursive: true })
  let failures = 0
  for (const [name, width, height] of [['phone', 390, 844], ['small-phone', 320, 700], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('http://127.0.0.1:5179/', { waitUntil: 'networkidle' })
    await page.locator('#login:visible, .dashboard-banner').first().waitFor({ timeout: 20000 })
    if (await page.locator('#login:visible').count()) {
      await page.locator('#login .lbox').waitFor()
      const animation = await page.locator('#login .lbox').evaluate(el => getComputedStyle(el).animationName)
      if (animation !== 'login-enter') throw new Error('Login entrance animation missing')
      await page.waitForTimeout(800)
      await page.screenshot({ path: 'test-results/' + name + '-login.png' })
      const sample = page.locator('[data-lid]').first()
      if (await sample.count()) {
        await sample.click()
        await page.locator('#l-go').click()
      }
    }
    try { await page.locator('.dashboard-banner').waitFor({ timeout: 15000 }) } catch (e) { console.error('Startup:', await page.locator('body').innerText(), errors); throw e }
    for (const route of ['home', 'orders', 'dispatch', 'excel', 'whatsapp', 'setup']) {
      await page.goto('http://127.0.0.1:5179/#' + route)
      await page.locator('#main').waitFor()
      await page.waitForFunction(() => document.querySelector('#main')?.children.length > 0, { timeout: 15000 })
      const layout = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        width: document.documentElement.scrollWidth,
        title: document.querySelector('#title')?.textContent
      }))
      if (layout.width > layout.viewport + 1) {
        console.error(name, route, 'horizontal overflow', layout)
        failures++
      }
    }
    await page.goto('http://127.0.0.1:5179/#orders')
    await page.getByRole('heading', { name: 'Order register' }).waitFor()
    await page.locator('.filter-panel').first().waitFor()
    await page.screenshot({ path: 'test-results/' + name + '-orders.png' })
    const filters = page.locator('.filter-panel').first()
    if (!await filters.evaluate(element => element.open)) await filters.locator('summary').click()
    await filters.locator('.flt').waitFor()
    await page.getByRole('button', { name: 'New order', exact: true }).click()
    await page.getByRole('heading', { name: 'New order', exact: true }).waitFor()
    if (!await page.locator('#workspaceFormDialog[open] .form input').count()) throw new Error('Order dialog did not render')
    await page.locator('#workspaceFormDialog').getByRole('button', { name: 'Close form' }).click()
    await page.locator('#workspaceFormDialog[open]').waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'New order', exact: true }).click()
    await page.locator('#workspaceFormDialog[open]').waitFor()
    await page.getByLabel('Party', { exact: true }).fill('Sample party')
    await page.locator('[data-b="od.lines.0.product"]').fill('Sample spice')
    await page.locator('[data-b="od.lines.0.bags"]').fill('12')
    if (await page.locator('[data-b="od.party"]').inputValue() !== 'Sample party') throw new Error('Party entry failed')
    await page.screenshot({ path: 'test-results/' + name + '-order.png', animations: 'disabled' })
    await page.goto('http://127.0.0.1:5179/#dispatch')
    await page.locator('[data-act="dpOpen"]').first().click()
    await page.locator('.form [data-b="dp.billNo"]').waitFor()
    await page.screenshot({ path: 'test-results/' + name + '-dispatch.png', animations: 'disabled' })
    await page.goto('http://127.0.0.1:5179/#home')
    await page.locator('.dashboard-banner').waitFor()
    await page.screenshot({ path: 'test-results/' + name + '.png' })
    if (errors.length) { console.error(name, errors); failures += errors.length }
    console.log(name + ' ' + width + 'x' + height + ' checked')
    await page.close()
  }
  if (failures) process.exitCode = 1
} finally {
  await browser?.close()
  await server.close()
}
