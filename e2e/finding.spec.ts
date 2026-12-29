import { Page, expect, test } from '@playwright/test'
import { openApp } from './open-app'

interface Told {
  text: string
  kind: string
  minutes: number
  wait?: string
}

/** The process of the worked example. */
const STEPS: Told[] = [
  { text: 'הלקוח פונה', kind: 'הודעה קבועה', minutes: 2 },
  { text: 'בירור מחיר', kind: 'חיפוש מידע', minutes: 10, wait: 'יומיים' },
  { text: 'כתיבת ההצעה', kind: 'הקלדה מחדש', minutes: 25 },
  { text: 'שליחה ומעקב', kind: 'תזכורת ורדיפה', minutes: 5 },
]

const next = (page: Page) => page.getByRole('button', { name: 'הבא' }).click()

/** A new visit with the worked example told to the end, standing at the review. */
async function tellWorkedExample(page: Page, name: string): Promise<void> {
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await page.locator('[name="kind"]').fill('התקנת מזגנים')
  await page.locator('[name="averageSale"]').fill('1800')
  await page.locator('[name="hourlyCost"]').fill('120')
  await page.getByRole('button', { name: 'מתחילים' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/hunt$/)

  for (let count = 0; count < 10; count++) {
    if (count === 1) {
      await page.getByRole('radio', { name: 'לא חזרנו' }).click()
      await next(page)
    } else {
      await page.getByRole('button', { name: 'לא בעיה אצלנו' }).click()
    }
  }
  await page.getByRole('button', { name: 'בודקים 1' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/dig$/)

  await next(page)
  for (const step of STEPS) {
    await page.locator('[name="what"]').fill(step.text)
    await page.getByRole('radio', { name: step.kind }).click()
    await next(page)
    await page.locator('[name="minutes"]').fill(`${step.minutes}`)
    await next(page)
    if (step.wait) {
      await page.getByRole('radio', { name: step.wait }).click()
      await page.getByRole('button', { name: 'כן', exact: true }).click()
    }
    await next(page)
  }
  await page.getByRole('button', { name: 'זה היה הסוף' }).click()
  await next(page)
  await next(page)
  await page.locator('[name="losses"]').fill('2')
  await next(page)
  await page.locator('[name="cases"]').fill('30')
  await next(page)
  await expect(page).toHaveURL(/\/visit\/[^/]+\/review$/)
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

test('007-1 the finding shows the hours that can be saved', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tellWorkedExample(page, name)

  await page.getByRole('button', { name: 'מראים ללקוח' }).click()

  await expect(page.getByText('11.5 עד 18 שעות', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/007-1.png', fullPage: true })
  await removeVisit(page, name)
})

test('007-2 writing the quote is sorted as possible now', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tellWorkedExample(page, name)

  await page.getByRole('button', { name: 'מראים ללקוח' }).click()
  await page.getByRole('button', { name: 'כל המשימות' }).click()

  const now = page.getByRole('region', { name: 'אפשר כבר עכשיו' })
  await expect(now).toContainText('כתיבת ההצעה')
  await page.screenshot({ path: 'e2e/screens/007-2.png', fullPage: true })
  await removeVisit(page, name)
})
