import { expect, test } from '@playwright/test'
import { openApp, toQuestions } from './open-app'

// The built app's service worker asks the server itself, past the prepared list below.
test.use({ serviceWorkers: 'block' })

test('005-1 the list with no visits says so', async ({ page }) => {
  // An empty list without deleting anything that is stored.
  await page.route('**/api/v1/visits', (route) => route.fulfill({ json: [] }))

  await openApp(page)

  await expect(page.getByText('עוד אין ביקורים')).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/005-1.png' })
})

test('005-2 an answer to the first question is listed as found', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await toQuestions(page, { about: 'מאפייה' })

  await page.getByRole('radio', { name: 'יום', exact: true }).click()
  const more = page.getByRole('button', { name: 'יותר', exact: true })
  for (let count = 1; count < 6; count++) await more.click()
  await page.getByRole('button', { name: 'די מציק' }).click()
  await page.getByRole('button', { name: 'הבא' }).click()

  const found = page.locator('.found')
  await expect(found).toContainText('מה מצאנו עד עכשיו')
  await expect(found).toContainText('לקוחות שמחכים לתשובה')
  await page.screenshot({ path: 'e2e/screens/005-2.png' })

  // Removes the visit this test made, once the server has its answers.
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
  await page.goto('/')
  const row = page.getByRole('listitem').filter({ hasText: name })
  await row.getByRole('button', { name: 'מחיקה' }).click()
  await page.getByRole('button', { name: 'אישור' }).click()
  await expect(row).toHaveCount(0)
})
