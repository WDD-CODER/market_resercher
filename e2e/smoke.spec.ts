import { expect, test } from '@playwright/test'

test('the app loads', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Market Researcher')
  await page.screenshot({ path: 'e2e/screens/smoke.png' })
})
