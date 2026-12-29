import { Page, expect } from '@playwright/test'

/** The development passcode of the server (plan 001); production never accepts it. */
const PASSCODE = '246810'

/** Signs in and waits for the visits list. Without `guide` the tablet has already seen every guide. */
export async function openApp(page: Page, { guide = false } = {}): Promise<void> {
  if (!guide) {
    await page.addInitScript(() => localStorage.setItem('guide.seen', '["know","ask","check"]'))
  }
  await page.goto('/login')
  await page.locator('#passcode').fill(PASSCODE)
  await page.getByRole('button', { name: 'כניסה' }).click()
  await expect(page.getByRole('heading', { name: 'הביקורים שלי' })).toBeVisible()
}

/**
 * From the business's details to the first subject: the privacy screen, with or without AI. With AI a new visit
 * begins as a conversation; here the AI is switched off, so the telling fails twice and the subjects are offered.
 */
export async function toFirstSubject(page: Page, { ai = false } = {}): Promise<void> {
  await page.getByRole('button', { name: 'הבא' }).click()
  await page.getByRole('button', { name: ai ? 'קראתי, ואפשר לנתח' : 'להמשיך בלי AI' }).click()
  await page.getByRole('button', { name: 'מתחילים' }).click()
  if (ai) {
    await page.getByRole('textbox', { name: 'ספרו לי על העסק' }).fill('עסק קטן')
    await page.getByRole('button', { name: 'הבא' }).click()
    await page.getByRole('button', { name: 'לנסות שוב' }).click()
    await page.getByRole('button', { name: 'להמשיך עם שאלות כלליות' }).click()
  }
  await expect(page.getByText('היכרות 1 מתוך 6')).toBeVisible()
}

/** Removes the visit a test made, once the server has its answers. */
export async function removeVisit(page: Page, name: string): Promise<void> {
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()
  await page.goto('/')
  const row = page.getByRole('listitem').filter({ hasText: name })
  await row.getByRole('button', { name: 'מחיקה' }).click()
  await page.getByRole('button', { name: 'אישור' }).click()
  await expect(row).toHaveCount(0)
}

/**
 * From the business's details to the first of the ten questions. `about` answers the first subject;
 * the others are not known.
 */
export async function toQuestions(
  page: Page,
  { about, ai = false }: { about: string; ai?: boolean },
): Promise<void> {
  await toFirstSubject(page, { ai })
  await page.locator('[name="answer"]').fill(about)
  await page.getByRole('button', { name: 'הבא' }).click()
  for (let subject = 2; subject <= 6; subject++) {
    await expect(page.getByText(`היכרות ${subject} מתוך 6`)).toBeVisible()
    await page.getByRole('button', { name: 'לא יודעים' }).click()
  }
  await page.getByRole('button', { name: 'נכון, ממשיכים לשאלות' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/hunt$/)
}
