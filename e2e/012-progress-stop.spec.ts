import { Page, expect, test } from '@playwright/test'
import { openApp, removeVisit, toQuestions } from './open-app'

/** A new visit with one problem found, standing at question 4. */
async function toFourthQuestion(page: Page, name: string): Promise<void> {
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await toQuestions(page, { about: 'מאפייה' })

  await page.getByRole('radio', { name: 'יום', exact: true }).click()
  await page.getByRole('button', { name: 'הבא' }).click()
  for (let count = 1; count < 3; count++) {
    await page.getByRole('button', { name: 'לא בעיה אצלנו' }).click()
  }
}

async function stop(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'סיום ותוצאה עכשיו' }).click()
  await page.getByRole('button', { name: 'כן, להכין תוצאה' }).click()
}

test('012-1 question 4 is counted in the header', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await toFourthQuestion(page, name)

  await expect(page.getByText('שאלה 4 מתוך 10')).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/012-1.png', fullPage: true })
  await removeVisit(page, name)
})

test('012-2 stopping at question 4 shows a preliminary finding', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await toFourthQuestion(page, name)

  await stop(page)

  await expect(page.getByText('ממצא ראשוני', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/012-2.png', fullPage: true })
  await removeVisit(page, name)
})

test('012-3 more questions return to question 4', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await toFourthQuestion(page, name)
  await stop(page)

  await page.getByRole('button', { name: 'לענות על עוד שאלות' }).click()

  await expect(page.getByText('שאלה 4 מתוך 10')).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/012-3.png', fullPage: true })
  await removeVisit(page, name)
})
