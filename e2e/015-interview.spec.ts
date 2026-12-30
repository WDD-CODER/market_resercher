import { randomUUID } from 'node:crypto'
import { Page, Route, expect, test } from '@playwright/test'
import { openApp, removeVisit, toFirstSubject } from './open-app'

/*
 * The conversation with a made-up AI: the test answers every interview route itself, so nothing is sent to the AI and
 * no key is needed.
 */

// In the built app the service worker would send the requests past the routes answered here.
test.use({ serviceWorkers: 'block' })

const entry = (part: 'map' | 'ask', question: string) => ({
  id: randomUUID(),
  part,
  question,
  kind: 'story',
  unit: '',
  choices: [],
  lens: 'late',
  from: '',
  purpose: '',
})

const THOUGHT = 'נראה שהמדפים עוצרים את המטבחים'
const READY = 'שלום, עבודות קטנות אצלנו ביום שלישי.'

const START = {
  kind: 'נגרות',
  area: 'השפלה',
  searchTopics: [],
  understood: '',
  questions: [1, 2, 3].map((n) => entry('map', `שאלת היכרות ${n}?`)),
}

const round = (number: number) => ({
  questions: Array.from({ length: number === 1 ? 4 : 3 }, (_, index) =>
    entry('ask', `סבב ${number}, שאלה ${index + 1}?`),
  ),
  insight: number === 2 ? THOUGHT : '',
  clues: [],
  theories: [],
})

const RESULT = {
  leaks: [
    {
      title: 'עבודות קטנות אוכלות את המטבחים',
      proof: ['תמיד באיחור'],
      how: 'המדף נכנס באמצע המטבח.',
      sum: '6 עבודות × 6 שעות',
      worth: '36 שעות בחודש',
      sure: 'follows',
      firstStep: 'לרכז ליום אחד.',
      solution: 'habit',
    },
  ],
  notNoticed: 'חשבתם שהנגר איטי.',
  move: { what: ['יום אחד לעבודות קטנות'], build: 'לוח שבועי', stays: 'ההחלטה' },
  readyNow: { title: 'הודעה', content: READY },
  compare: null,
  leaveAlone: 'השיחה עם האדריכלית',
  checkFirst: 'כמה ימים הלכו על מדפים',
}

async function answer(route: Route): Promise<void> {
  const request = route.request()
  const origin = (await request.headerValue('origin')) ?? '*'
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'authorization, content-type',
  }
  if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
  const path = new URL(request.url()).pathname.split('/').pop()
  const reply: Record<string, () => unknown> = {
    start: () => START,
    research: () => ({ brief: 'A brief.' }),
    round: () => round(request.postDataJSON().round),
    draft: () => RESULT,
    result: () => RESULT,
  }
  await route.fulfill({ headers, json: reply[path!]() })
}

const next = (page: Page) => page.getByRole('button', { name: 'הבא', exact: true }).click()
const question = (page: Page, name: string) => expect(page.getByRole('heading', { name })).toBeVisible()

/** A new visit with AI, told about, standing at the first question of the map. */
async function tell(page: Page, name: string): Promise<void> {
  await page.route('**/api/v1/interview/**', answer)
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)
  await next(page)
  await page.getByRole('button', { name: 'קראתי, ואפשר לנתח' }).click()
  await page.getByRole('button', { name: 'מתחילים' }).click()
  await page.getByRole('textbox', { name: 'ספרו לי על העסק' }).fill('נגרות, מטבחים בהזמנה.')
  await next(page)
  await question(page, 'שאלת היכרות 1?')
}

/** Past the map and the first round, answering the first two of its questions. */
async function toSecondQuestionOfRoundOne(page: Page): Promise<void> {
  for (let n = 1; n <= 3; n++) {
    await question(page, `שאלת היכרות ${n}?`)
    await next(page)
  }
  for (let n = 1; n <= 2; n++) {
    await question(page, `סבב 1, שאלה ${n}?`)
    await page.locator('textarea').fill('כן')
    await next(page)
  }
  await question(page, 'סבב 1, שאלה 3?')
}

test('015-1 after the telling the header counts 2 of 4', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tell(page, name)

  await expect(page.getByText('היכרות 2 מתוך 4')).toBeVisible()
  await page.screenshot({ path: 'e2e/screens/015-1.png', fullPage: true })
  await removeVisit(page, name)
})

test('015-2 a corrected thought opens the next question', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await tell(page, name)
  await toSecondQuestionOfRoundOne(page)
  await next(page)
  await next(page)
  await question(page, THOUGHT)

  await page.getByRole('button', { name: 'לא בדיוק' }).click()
  await page.getByRole('textbox', { name: 'לא בדיוק' }).fill('לא המדפים, הספק')
  await next(page)

  await question(page, 'סבב 2, שאלה 1?')
  await page.screenshot({ path: 'e2e/screens/015-2.png', fullPage: true })
  await removeVisit(page, name)
})

test('015-3 the result has a ready text that is copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const name = `בדיקה ${Date.now()}`
  await tell(page, name)
  await toSecondQuestionOfRoundOne(page)

  await page.getByRole('button', { name: 'סיום ותוצאה עכשיו' }).click()
  await page.getByRole('button', { name: 'כן, להכין תוצאה' }).click()

  await expect(page.getByRole('heading', { name: 'מוכן לשימוש כבר היום' })).toBeVisible()
  await page.getByRole('button', { name: 'העתקה', exact: true }).click()
  await expect(page.getByRole('button', { name: 'הועתק' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(READY)
  await page.screenshot({ path: 'e2e/screens/015-3.png', fullPage: true })
  // The result has no header; back on the open question the save state shows again.
  await page.getByRole('button', { name: 'לענות על עוד שאלות' }).click()
  await question(page, 'סבב 1, שאלה 3?')
  await removeVisit(page, name)
})

test('015-4 without AI a new visit opens the six subjects', async ({ page }) => {
  const name = `בדיקה ${Date.now()}`
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill(name)

  await toFirstSubject(page)

  await page.screenshot({ path: 'e2e/screens/015-4.png', fullPage: true })
  await removeVisit(page, name)
})
