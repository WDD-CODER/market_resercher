import { Page, expect, test } from '@playwright/test'
import { openApp } from './open-app'

/** A new visit with one problem, standing at the first question of the deep check. */
async function openDig(page: Page, name: string): Promise<void> {
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await page.locator('[name="kind"]').fill('מאפייה')
  await page.getByRole('button', { name: 'מתחילים' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/hunt$/)

  await page.getByRole('radio', { name: 'יום', exact: true }).click()
  await page.getByRole('button', { name: 'הבא' }).click()
  for (let count = 1; count < 10; count++) {
    await page.getByRole('button', { name: 'לא בעיה אצלנו' }).click()
  }
  await page.getByRole('button', { name: 'בודקים 1' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/dig$/)
}

/** From the first question to the waiting time of the first step. */
async function tellFirstStep(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'הבא' }).click()
  await page.locator('[name="what"]').fill('בירור מחיר')
  await page.getByRole('button', { name: 'הבא' }).click()
  await page.getByRole('button', { name: 'הבא' }).click()
}

/** Removes the visit this test made, once the server has its answers. */
async function removeVisit(page: Page, name: string): Promise<void> {
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
  await page.goto('/')
  const row = page.getByRole('listitem').filter({ hasText: name })
  await row.getByRole('button', { name: 'מחיקה' }).click()
  await page.getByRole('button', { name: 'אישור' }).click()
  await expect(row).toHaveCount(0)
}

test('006-1 two days of waiting with a waiting customer are drawn', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await openDig(page, name)
  await tellFirstStep(page)

  await page.getByRole('radio', { name: 'יומיים' }).click()
  await page.getByRole('button', { name: 'כן', exact: true }).click()

  const path = page.getByRole('region', { name: 'התהליך שלכם' })
  await expect(path).toContainText('יומיים המתנה')
  await expect(path).toContainText('והלקוח מחכה')
  await page.screenshot({ path: 'e2e/screens/006-1.png' })
  await removeVisit(page, name)
})

test('006-2 an answer given offline is still there after a reload', async ({ page, context }) => {
  const name = `בדיקה ${Date.now()}`
  await openDig(page, name)
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()

  await context.setOffline(true)
  await page.locator('[name="trigger"]').fill('לקוחה ביקשה הצעת מחיר')
  await expect(page.getByText('נשמר בטאבלט')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
  await page.reload()

  await expect(page.locator('[name="trigger"]')).toHaveValue('לקוחה ביקשה הצעת מחיר')
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/006-2.png' })
  await removeVisit(page, name)
})
