import { expect, test } from '@playwright/test'
import { openApp, removeVisit, toFirstSubject } from './open-app'

test('010-1 after the first subject the header counts the second', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await toFirstSubject(page)

  await page.locator('[name="answer"]').fill('מתקנים מזגנים לבתים')
  await page.getByRole('button', { name: 'הבא' }).click()

  await expect(page.getByText('היכרות 2 מתוך 6')).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/010-1.png', fullPage: true })
  await removeVisit(page, name)
})

test('a tablet held upright has no drawing behind the words', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 })
  await openApp(page)

  await expect(page.locator('app-backdrop')).toBeHidden()
})

test("010-2 without the AI the summary shows the owner's own words", async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await toFirstSubject(page)

  for (let subject = 1; subject <= 6; subject++) {
    await expect(page.getByText(`היכרות ${subject} מתוך 6`)).toBeVisible()
    await page.locator('[name="answer"]').fill(`תשובה מספר ${subject}`)
    await page.getByRole('button', { name: 'הבא' }).click()
  }

  await expect(page.getByRole('heading', { name: 'כך הבנו את העסק שלכם. נכון?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'תשובה מספר 3' })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/010-2.png', fullPage: true })
  await removeVisit(page, name)
})
