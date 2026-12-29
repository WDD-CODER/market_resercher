import { Page, expect, test } from '@playwright/test'
import { openApp, toQuestions } from './open-app'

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

/** A new visit with the worked example told to the end, standing at the finding. */
async function tellWorkedExample(page: Page, name: string): Promise<void> {
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await page.locator('[name="averageSale"]').fill('1800')
  await page.locator('[name="hourlyCost"]').fill('120')
  await toQuestions(page, { about: 'התקנת מזגנים' })

  for (let count = 0; count < 10; count++) {
    if (count === 1) {
      await page.getByRole('radio', { name: 'לא חזרנו' }).click()
      await next(page)
    } else {
      await page.getByRole('button', { name: 'לא בעיה אצלנו' }).click()
    }
  }
  await page.getByRole('button', { name: 'בודקים את זה' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/dig$/)

  await page.locator('[name="told"]').fill(STEPS.map((step) => step.text).join('\n'))
  await next(page)
  for (const [index, step] of STEPS.entries()) {
    const row = page.locator('li[data-step]').nth(index)
    await row.locator('[data-cell="text"]').click()
    await page.getByRole('radio', { name: step.kind }).click()
    await row.locator('[data-cell="minutes"]').click()
    await page.locator('[name="minutes"]').fill(`${step.minutes}`)
    if (step.wait) {
      await row.locator('[data-cell="wait"]').click()
      await page.getByRole('radio', { name: step.wait }).click()
      await page.getByRole('button', { name: 'כן', exact: true }).click()
    }
  }
  await page.getByRole('button', { name: 'נכון, הלאה' }).click()
  await next(page)
  await next(page)
  await page.locator('[name="losses"]').fill('2')
  await page.locator('[name="cases"]').fill('30')
  await next(page)
  await page.getByRole('button', { name: 'לראות את הממצא' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/finding$/)
  // The report and the visits list do not say whether the answers are saved, so it is checked here.
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
}

/** Removes the visit this test made. */
async function removeVisit(page: Page, name: string): Promise<void> {
  await page.goto('/')
  const row = page.getByRole('listitem').filter({ hasText: name })
  await row.getByRole('button', { name: 'מחיקה' }).click()
  await page.getByRole('button', { name: 'אישור' }).click()
  await expect(row).toHaveCount(0)
}

test('007-1 the finding shows the hours that can be saved', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tellWorkedExample(page, name)

  await expect(page.getByText('7.5 עד 12 שעות', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/007-1.png', fullPage: true })
  await removeVisit(page, name)
})

test('007-2 writing the quote is sorted as possible now', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tellWorkedExample(page, name)

  await page.getByRole('button', { name: 'כל המשימות' }).click()

  const now = page.getByRole('region', { name: 'אפשר כבר עכשיו' })
  await expect(now).toContainText('כתיבת ההצעה')
  await page.screenshot({ path: 'e2e/screens/007-2.png', fullPage: true })
  await removeVisit(page, name)
})

test('013-1 the finding says which solution fits and how ready the owner is', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tellWorkedExample(page, name)

  await expect(page.getByRole('heading', { name: 'איזה פתרון מתאים' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'עד כמה אפשר להתחיל' })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/013-1.png', fullPage: true })
  await removeVisit(page, name)
})

test('013-2 the report holds three stages', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tellWorkedExample(page, name)

  await page.getByRole('button', { name: 'לדוח' }).click()

  await expect(page.getByRole('heading', { name: 'שלושת החודשים הקרובים' })).toBeVisible()
  await expect(page.locator('.stage')).toHaveCount(3)
  await page.screenshot({ path: 'e2e/screens/013-2.png', fullPage: true })
  await removeVisit(page, name)
})

test('013-3 the report goes back to the visits list', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tellWorkedExample(page, name)
  await page.getByRole('button', { name: 'לדוח' }).click()

  await page.getByRole('button', { name: 'לרשימת הביקורים' }).click()

  await expect(page.getByRole('heading', { name: 'הביקורים שלי' })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/013-3.png', fullPage: true })
  await removeVisit(page, name)
})
