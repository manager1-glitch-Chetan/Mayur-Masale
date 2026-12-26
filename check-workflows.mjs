import { createServer } from 'vite'
import { chromium } from 'playwright-core'

const executablePath = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const server = await createServer({ server: { host: '127.0.0.1', port: 5180, strictPort: true } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ executablePath, headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort()
  })
  const action = name => page.locator(`[data-act="${name}"]`)
  const check = (condition, message) => { if (!condition) throw new Error(message) }
  await page.goto('http://127.0.0.1:5180/')
  await page.locator('#login:visible, .dashboard-banner').first().waitFor()
  if (await page.locator('#login:visible').count()) {
    await page.locator('[data-lid]').first().click()
    await page.locator('#l-go').click()
  }
  await page.locator('.dashboard-banner').waitFor()
  await page.goto('http://127.0.0.1:5180/#orders')
  await action('newOrder').click()
  await page.locator('[data-b="od.party"]').fill('Layout test party')
  await page.locator('[data-b="od.lines.0.product"]').fill('Test turmeric')
  await page.locator('[data-b="od.lines.0.bags"]').fill('12')
  await page.locator('[data-b="od.lines.0.pack"]').selectOption('20')
  await page.waitForFunction(() => document.querySelector('[data-c="ot"]')?.textContent.includes('240'))
  await action('lineAdd').click()
  check(await page.locator('[data-b^="od.lines."][data-b$=".product"]').count() === 2, 'Add product failed')
  await action('lineDel').last().click()
  await action('orderDraft').click()
  await page.waitForFunction(() => location.hash === '#orders')
  await page.getByText('Layout test party', { exact: true }).first().waitFor()
  await page.locator('#q-orders').fill('Layout test party')
  await page.getByText('Layout test party', { exact: true }).first().waitFor()
  if (!await page.locator('.filter-panel').first().evaluate(el => el.open)) {
    await page.locator('.filter-panel > summary').first().click()
  }
  await page.locator('#tc-orders').click()
  await page.locator('#q-orders').fill('Layout test party')
  await page.getByText('Layout test party', { exact: true }).first().locator('..').locator('..').locator('[data-act="orderOpen"]').click()
  await page.locator('#title').filter({ hasText: 'Order journey' }).waitFor()
  await action('orderEdit').first().click()
  await page.locator('[data-b="od.party"]').waitFor()
  check(await page.locator('[data-b="od.party"]').inputValue() === 'Layout test party', 'Draft edit lost party')
  await action('orderSave').click()
  await page.waitForFunction(() => location.hash === '#orders')
  await page.goto('http://127.0.0.1:5180/#dispatch')
  const row = page.locator('tr').filter({ hasText: 'Layout test party' })
  await row.first().locator('[data-act="dpOpen"]').click()
  await page.locator('[data-b="dp.billNo"]').fill('TEST-INVOICE-1')
  await page.locator('[data-b^="dp.bags."]').first().fill('13')
  await page.locator('[data-c="de"]').filter({ hasText: /only 12 bags remain/ }).waitFor()
  await page.locator('[data-b^="dp.bags."]').first().fill('5')
  await page.waitForFunction(() => document.querySelector('[data-c="dq"]')?.textContent.includes('100'))
  await action('dpSave').click()
  await page.getByText(/invoice copy is missing/i).first().waitFor()
  await action('dpSave').click()
  await page.getByText('Dispatch saved', { exact: true }).waitFor()
  check(errors.length === 0, 'Browser errors: ' + errors.join('; '))
  console.log('Passed local demo workflow: live totals, product rows, draft, edit, submit and partial dispatch.')
} finally {
  await browser?.close()
  await server.close()
}
