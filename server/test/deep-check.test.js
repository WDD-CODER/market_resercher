import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { readConfig } from '../config.js'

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
