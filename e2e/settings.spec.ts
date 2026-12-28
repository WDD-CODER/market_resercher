import { expect, test } from '@playwright/test'
import { openApp } from './open-app'

test('with the AI switched off, question 1 has the general wording', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'הגדרות' }).click()
  await page.getByRole('button', { name: 'בלי AI' }).click()
  await expect(page.getByRole('button', { name: 'בלי AI' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: 'חזרה לביקורים' }).click()

  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="kind"]').fill('מוסך')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'מתחילים' }).click()

  await expect(
    page.getByRole('heading', {
      name: 'חשבו על הלקוח החדש האחרון שפנה. כמה זמן עבר עד שענו לו?',
    }),
  ).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/009-1.png', fullPage: true })
})
