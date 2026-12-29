import { Page, expect } from '@playwright/test'

/** The development passcode of the server (plan 001); production never accepts it. */
const PASSCODE = '246810'

/** Signs in and waits for the visits list. */
export async function openApp(page: Page): Promise<void> {
  await page.goto('/login')
  await page.locator('#passcode').fill(PASSCODE)
  await page.getByRole('button', { name: 'כניסה' }).click()
  await expect(page.getByRole('heading', { name: 'הביקורים שלי' })).toBeVisible()
}
