import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { readConfig } from '../config.js'
import { validateVisit } from '../utils/validate-visit.js'

const config = readConfig({ CLAUDE_KEY_MAIN: 'secret-key-value' })

async function start(t, answer) {
  const calls = []
  const app = createApp({
    config,
    askClaude: async request => {
      calls.push(request)
      return answer()
    }
  })
  const server = app.listen(0)
  t.after(() => server.close())
  const url = `http://localhost:${server.address().port}/api/v1`
  const login = await fetch(`${url}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: '246810' })
  })
  const { accessToken } = await login.json()
  const send = async (path, body) => {
    const response = await fetch(`${url}/ai${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(body)
    })
    return { status: response.status, body: await response.json() }
  }
  return { calls, send }
}

const step = (text, change = {}) => ({
  text,
  who: 'אני',
  tool: 'phone',
  kind: 'lookup',
  activeMinutes: 0,
  waitMinutes: 0,
  ...change
})

test('a case without numbers gives steps without numbers', async t => {
  const { send, calls } = await start(t, () => ({
    steps: [step('בירור 7 מחירים', { activeMinutes: 10, waitMinutes: 1440 }), step('כתיבה', { tool: 'none' })]
  }))

  const { status, body } = await send('/steps', { told: 'ביררתי מחיר וכתבתי הצעה' })

  assert.equal(status, 200)
  assert.deepEqual(
    body.steps.map(entry => [entry.text, entry.activeMinutes, entry.waitMinutes, entry.tool]),
    [['בירור מחירים', null, 0, 'phone'], ['כתיבה', null, 0, null]]
  )
  assert.equal(calls[0].effort, 'low')
  assert.equal(calls[0].timeoutMs, 20000)
})

test('a time said in words or in numbers stays', async t => {
  const { send } = await start(t, () => ({
    steps: [step('בירור', { activeMinutes: 10, waitMinutes: 2880 }), step('שליחה', { waitMinutes: 180 })]
  }))

  const { body } = await send('/steps', { told: 'ביררתי 10 דקות, חיכיתי יומיים, ואז עוד שלוש שעות' })

  assert.deepEqual(body.steps.map(entry => [entry.activeMinutes, entry.waitMinutes]), [[10, 2880], [null, 180]])
})

test('a time said in tens, in teens or with a half stays', async t => {
  for (const [told, minutes] of [['עשרים וחמש דקות', 25], ['שבע עשרה דקות', 17], ['שעה וחצי', 90], ['שלוש וחצי שעות', 210]]) {
    const { send } = await start(t, () => ({ steps: [step('עבודה', { activeMinutes: minutes })] }))

    const { body } = await send('/steps', { told })

    assert.equal(body.steps[0].activeMinutes, minutes, told)
  }
})

test('nine steps are cut to eight', async t => {
  const { send } = await start(t, () => ({ steps: Array.from({ length: 9 }, (_, i) => step(`שלב ${'א'.repeat(i + 1)}`)) }))

  const { body } = await send('/steps', { told: 'סיפור ארוך' })

  assert.equal(body.steps.length, 8)
})

test('an empty or too long telling is refused', async t => {
  const { send, calls } = await start(t, () => ({ steps: [] }))

  assert.equal((await send('/steps', { told: ' ' })).status, 400)
  assert.equal((await send('/steps', { told: 'א'.repeat(2001) })).status, 400)
  assert.equal(calls.length, 0)
})

const facts = ['offer', 'arrival', 'journey', 'people', 'records', 'risk'].map(id => ({
  id,
  answer: '',
  unknown: false
}))
const probe = question => ({
  question,
  choices: [
    { label: 'מהספק', drawing: 'supplier' },
    { label: 'מהלקוח', drawing: 'customer' }
  ]
})
const problem = { title: 'הצעות מחיר', told: 'ביררתי מחיר', steps: [step('בירור')] }

test('probe returns exactly two', async t => {
  const three = ['מאיפה המחיר מגיע?', 'מי מחליט?', 'מה קורה כשזה נתקע?']
  const { send, calls } = await start(t, () => ({ probes: three.map(probe) }))

  const { status, body } = await send('/probe', { facts, problem })

  assert.equal(status, 200)
  assert.deepEqual(body.probes.map(entry => entry.question), three.slice(0, 2))
  assert.deepEqual(body.probes[0].choices[0], { id: 'a1', label: 'מהספק', drawing: 'supplier', isProblem: false })
  assert.equal(calls[0].effort, 'high')
  assert.equal(calls[0].timeoutMs, 45000)
})

test('one usable question is not enough', async t => {
  const { send } = await start(t, () => ({ probes: [probe('מי מחליט?'), probe('בלי סימן שאלה')] }))

  assert.equal((await send('/probe', { facts, problem })).status, 503)
})

test('the server keeps the new fields of a visit and of a problem', () => {
  const id = '11111111-1111-4111-8111-111111111111'
  const cursor = { stage: 'hunt', prompt: 3, problem: 0, step: 0, question: '' }
  const visit = {
    id, revision: 1, createdAt: '', updatedAt: '', lang: 'he',
    cursor: { ...cursor, stage: 'finding' },
    stoppedAt: cursor,
    early: { headline: 'כותרת', told: 'מה', solution: 'פתרון', unknown: 'עוד', answers: 3 },
    business: {
      name: '', contact: '', phone: '', kind: '', people: null, tools: [], averageSale: null, hourlyCost: null,
      aiConsent: false
    },
    prompts: [], hunt: [], finding: null,
    problems: [{
      id, promptId: 'lost-quote', title: '', trigger: '', steps: [], exception: '', exceptionsLastMonth: null,
      lossesLastMonth: null, casesPerMonth: null, ease: 2, info: 2, safety: 2,
      told: 'סיפור', owner: 'team', access: 'outside',
      probes: [{ question: 'מי?', choices: [], choice: '', note: '' }]
    }]
  }

  assert.deepEqual(validateVisit(visit), [])
  assert.deepEqual(validateVisit({ ...visit, problems: [{ ...visit.problems[0], owner: 'dog' }] }), [
    'problems[0].owner'
  ])
})

const early = {
  preliminary: true,
  kind: 'מוסך',
  answer: { title: 'הצעות מחיר', choice: 'יומיים', note: '', timesLastMonth: 6, bother: 3 }
}
const wording = change => ({
  headline: 'המחיר מעכב אתכם. שם כדאי להתחיל.',
  told: 'יומיים המתנה, 6 פעמים בחודש.',
  solution: 'הבקשה יוצאת לספק לבד.',
  unknown: 'כמה זמן עבודה זה לוקח.',
  ...change
})

test('a preliminary finding holds no hours', async t => {
  for (const change of [{ solution: 'אפשר לחסוך 6 שעות בחודש.' }, { solution: 'חוסכים מאות שקלים.' }, { solution: 'חוסכים מאות ש״ח.' }]) {
    const { send } = await start(t, () => wording(change))
    assert.equal((await send('/finding', early)).status, 503)
  }
  const { send } = await start(t, () => ({ ...wording(), hours: 12 }))

  const { status, body } = await send('/finding', early)

  assert.equal(status, 200)
  assert.deepEqual(body, wording())
})
