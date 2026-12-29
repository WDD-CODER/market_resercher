import { Page, expect, test } from '@playwright/test'
import { openApp, removeVisit, toFirstSubject, toQuestions } from './open-app'

const HELP_TEXT = 'חושבים על הפעם האחרונה שזה קרה באמת, לא על הממוצע.'

async function newVisit(page: Page): Promise<string> {
  const name = `בדיקה ${Date.now()}`
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  return name
}

const questionHelp = (page: Page) => page.locator('.heading button[data-help]')

test('014-1 question 1: "?" shows the help and hides it again', async ({ page }) => {
  await openApp(page)
  const name = await newVisit(page)
  await toQuestions(page, { about: 'מתקנים מזגנים לבתים' })
  await expect(page.getByText('שאלה 1 מתוך 10')).toBeVisible()

  await questionHelp(page).click()
  await expect(page.getByText(HELP_TEXT)).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/014-1.png' })

  await questionHelp(page).click()
  await expect(page.getByText(HELP_TEXT)).toBeHidden()
  await removeVisit(page, name)
})

test('014-2 a new browser gets the guide once', async ({ page }) => {
  await openApp(page, { guide: true })
  const name = await newVisit(page)
  await toFirstSubject(page)
  await expect(page.getByText('הסבר 1 מתוך 3')).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/014-2.png' })

  await page.getByRole('button', { name: 'לדלג על ההסברים' }).click()
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
  await page.reload()

  await expect(page.getByText('היכרות 1 מתוך 6')).toBeVisible()
  await expect(page.getByText('הסבר 1 מתוך 3')).toBeHidden()
  await removeVisit(page, name)
})

test('014-3 an open help stays inside the screen', async ({ page }) => {
  await openApp(page)
  const name = await newVisit(page)
  await toQuestions(page, { about: 'מתקנים מזגנים לבתים' })

  for (const width of [375, 800, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await questionHelp(page).click()
    const help = page.locator('[popover]:popover-open')
    await expect(help).toBeVisible()
    await expect(async () => {
      const box = (await help.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
      expect(box.y + box.height).toBeLessThanOrEqual(800)
    }).toPass()
    await page.keyboard.press('Escape')
    await expect(help).toBeHidden()
  }
  await removeVisit(page, name)
})

test('014-4 a sideways tablet keeps its layout with the help buttons', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openApp(page)
  const name = await newVisit(page)

  const title = (await page.locator('app-business h1').boundingBox())!
  const field = (await page.locator('[name="name"]').boundingBox())!
  expect(title.y + title.height).toBeLessThanOrEqual(field.y)

  await toFirstSubject(page)
  for (let subject = 2; subject <= 5; subject++) {
    await page.getByRole('button', { name: 'לא יודעים' }).click()
    await expect(page.getByText(`היכרות ${subject} מתוך 6`)).toBeVisible()
  }
  // 10px of slack, as the screen had before the help buttons.
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight))
    .toBeLessThanOrEqual(810)
  await removeVisit(page, name)
})
