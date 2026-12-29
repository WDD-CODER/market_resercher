import { expect, test } from '@playwright/test'
import { openApp, removeVisit, toQuestions } from './open-app'
import general from '../server/utils/hunt-prompts.json' with { type: 'json' }

/** The server of the app under test; a slot serves it on another port. */
const API = `${process.env['E2E_API_URL'] ?? 'http://localhost:3000'}/api/v1`

test('011-1 the question bank shows a saved question', async ({ page, request }) => {
  const question = `כמה זמן חיכיתם לחלק ${Date.now()}?`
  const login = await request.post(`${API}/auth/login`, { data: { passcode: '246810' } })
  const headers = { Authorization: `Bearer ${(await login.json()).accessToken}` }
  const prompt = { ...general[0], question, topic: general[0].title, purpose: 'לגלות המתנות' }
  const saved = await request.post(`${API}/questions`, { headers, data: { prompt, offer: '' } })
  const { _id } = await saved.json()

  await openApp(page)
  await page.goto('/bank')

  await expect(page.getByRole('heading', { name: 'מאגר השאלות' })).toBeVisible()
  await expect(page.getByRole('heading', { name: question })).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/011-1.png', fullPage: true })
  await request.delete(`${API}/questions/${_id}`, { headers })
})

test('011-2 without the AI the first general question has no bookmark', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)

  await toQuestions(page, { about: 'מתקנים מזגנים לבתים' })

  await expect(page.getByRole('heading', { name: general[0].question })).toBeVisible()
  await expect(page.getByRole('button', { name: 'לשמור את השאלה במאגר' })).toHaveCount(0)
  await page.screenshot({ path: 'e2e/screens/011-2.png', fullPage: true })
  await removeVisit(page, name)
})
