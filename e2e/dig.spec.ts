import { Page, expect, test } from '@playwright/test'
import { openApp, removeVisit, toQuestions } from './open-app'

/** A new visit with one problem, standing at the first screen of the deep check. */
async function openDig(page: Page, name: string): Promise<void> {
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await toQuestions(page, { about: 'מאפייה' })

  await page.getByRole('radio', { name: 'יום', exact: true }).click()
  await page.getByRole('button', { name: 'הבא' }).click()
  for (let count = 1; count < 10; count++) {
    await page.getByRole('button', { name: 'לא בעיה אצלנו' }).click()
  }
  await page.getByRole('button', { name: 'בודקים את זה' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/dig$/)
}

test('006-1 two days of waiting show on the step', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await openDig(page, name)
  await page.locator('[name="told"]').fill('בירור מחיר')
  await page.getByRole('button', { name: 'הבא' }).click()

  const step = page.locator('li[data-step]').first()
  await step.locator('[data-cell="wait"]').click()
  await page.getByRole('radio', { name: 'יומיים' }).click()
  await page.getByRole('button', { name: 'כן', exact: true }).click()

  await expect(step.locator('[data-cell="wait"]')).toContainText('יומיים')
  await page.screenshot({ path: 'e2e/screens/006-1.png', fullPage: true })
  await removeVisit(page, name)
})

test('006-2 an answer given offline is still there after a reload', async ({ page, context }) => {
  const name = `בדיקה ${Date.now()}`
  await openDig(page, name)
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()

  await context.setOffline(true)
  await page.locator('[name="told"]').fill('לקוחה ביקשה הצעת מחיר')
  await expect(page.getByText('נשמר בטאבלט')).toBeVisible()
  await context.setOffline(false)
  // A first try made while the connection is only coming back is followed by one 5 seconds later.
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible({ timeout: 15_000 })
  await page.reload()

  await expect(page.locator('[name="told"]')).toHaveValue('לקוחה ביקשה הצעת מחיר')
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/006-2.png' })
  await removeVisit(page, name)
})
