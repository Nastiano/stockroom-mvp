import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  return errors
}

test('the inventory loads without errors and fits the screen', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('./')
  await expect(page.getByTestId('product')).toHaveCount(7)
  await expect(page.getByText('Local demo')).toBeVisible()
  const width = page.viewportSize()!.width
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}.png`, fullPage: true })
  expect(errors).toEqual([])
})

test('stock movements persist after reload; oversized exits are refused', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Stock out: Wall paint white 4 L' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Quantity').fill('99')
  await dialog.getByRole('button', { name: 'Record movement' }).click()
  await expect(dialog.getByText('There is not enough stock for this exit.')).toBeVisible()
  await dialog.getByLabel('Quantity').fill('5')
  await dialog.getByLabel('Note').fill('Site job')
  await dialog.getByRole('button', { name: 'Record movement' }).click()
  await expect(dialog).toBeHidden()
  const row = page.getByTestId('product').filter({ hasText: 'Wall paint white 4 L' })
  await expect(row.getByText('Low stock')).toBeVisible()
  await page.reload()
  await expect(row.locator('strong')).toHaveText('8')
  await expect(page.getByRole('region', { name: 'Movement history' }).getByText('Site job')).toBeVisible()
})

test('exports the filtered list as CSV', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Low stock only').check()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export CSV' }).click()])
  expect(download.suggestedFilename()).toBe('stockroom-products.csv')
  const lines = (await readFile(await download.path(), 'utf8')).trim().split('\r\n')
  expect(lines).toHaveLength(5)
  expect(lines.every((line, i) => i === 0 || line.endsWith(',yes'))).toBe(true)
})

test('Spanish interface', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'ES', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Nuevo producto' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})
