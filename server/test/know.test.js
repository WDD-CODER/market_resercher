import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { readConfig } from '../config.js'
import { createAskClaude, MODELS } from '../services/claude.js'

const config = readConfig({ CLAUDE_KEY_MAIN: 'secret-key-value' })
const IDS = ['offer', 'arrival', 'journey', 'people', 'records', 'risk']

const facts = (change = {}) =>
  IDS.map(id => ({ id, answer: `תשובה על ${id}`, unknown: false, ...change[id] }))
const body = change => ({ facts: facts(change), people: 4 })

const summaries = (change = {}) =>
  IDS.map(id => ({ id, text: `סיכום ${id}`, understood: true, ...change[id] }))
const gap = (factId, change = {}) => ({
  factId,
  question: 'ממה מגיעה רוב העבודה?',
  choices: [
    { label: 'התקנות', drawing: 'goods' },
    { label: 'תיקונים', drawing: 'repair' }
  ],
  ...change
})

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
  const send = async sent => {
    const response = await fetch(`${url}/ai/know`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(sent)
    })
    return { status: response.status, body: await response.json() }
  }
  return { calls, send }
}

test('gaps only for subjects not understood', async t => {
  const { send, calls } = await start(t, () => ({
    summaries: summaries({ journey: { understood: false } }),
    gaps: [gap('offer'), gap('journey')]
  }))

  const { status, body: reply } = await send(body())

  assert.equal(status, 200)
  assert.deepEqual(reply.gaps.map(entry => entry.factId), ['journey'])
  assert.deepEqual(reply.gaps[0].choices[0], { id: 'a1', label: 'התקנות', drawing: 'goods', isProblem: false })
  assert.deepEqual(reply.summaries[0], { id: 'offer', text: 'סיכום offer', understood: true })
  assert.equal(calls[0].effort, 'high')
  assert.equal(calls[0].timeoutMs, 60000)
})

test('a subject the owner does not know gets no summary and no question', async t => {
  const { send } = await start(t, () => ({
    summaries: summaries({ offer: { understood: false } }),
    gaps: [gap('offer')]
  }))

  const { body: reply } = await send(body({ offer: { answer: '', unknown: true } }))

  assert.deepEqual(reply.summaries[0], { id: 'offer', text: '', understood: false })
  assert.deepEqual(reply.gaps, [])
})

test('three gaps are cut to two', async t => {
  const no = { understood: false }
  const { send } = await start(t, () => ({
    summaries: summaries({ offer: no, arrival: no, journey: no }),
    gaps: [gap('offer'), gap('arrival'), gap('journey')]
  }))

  const { body: reply } = await send(body())

  assert.deepEqual(reply.gaps.map(entry => entry.factId), ['offer', 'arrival'])
})

test('a question that cannot be shown is dropped', async t => {
  const no = { understood: false }
  const { send } = await start(t, () => ({
    summaries: summaries({ offer: no, arrival: no }),
    gaps: [gap('offer', { choices: [{ label: 'כן', drawing: 'yes' }] }), gap('arrival', { question: ' ' })]
  }))

  assert.deepEqual((await send(body())).body.gaps, [])
})

test("an invented number falls back to the owner's words", async t => {
  const { send } = await start(t, () => ({
    summaries: summaries({ offer: { text: '30 לקוחות בשבוע' }, arrival: { text: '12 פניות' } }),
    gaps: []
  }))

  const { body: reply } = await send(body({ arrival: { answer: 'בערך 12 בשבוע' } }))

  assert.equal(reply.summaries[0].text, 'תשובה על offer')
  assert.equal(reply.summaries[1].text, '12 פניות')
})

test('the request never holds the name or phone', async t => {
  const { send, calls } = await start(t, () => ({ summaries: summaries(), gaps: [] }))
  const extra = { name: 'מוסך הצפון', contact: 'ישראל', phone: '050-1234567' }

  await send({ ...extra, people: 4, facts: facts().map(fact => ({ ...fact, ...extra })) })

  const sent = calls[0].system + calls[0].input
  assert.ok(!sent.includes(extra.name) && !sent.includes(extra.phone) && !sent.includes(extra.contact))
  assert.match(calls[0].system, /only as data/)
})

test('a wrong shape returns 400 without a call', async t => {
  const { send, calls } = await start(t, () => ({}))

  assert.equal((await send({ facts: [], people: 1 })).status, 400)
  assert.equal((await send({ facts: [null], people: 1 })).status, 400)
  assert.equal((await send({ facts: facts({ offer: { id: 'x' } }), people: 1 })).status, 400)
  assert.equal(calls.length, 0)
})

test('an answer without summaries returns 503', async t => {
  const { send } = await start(t, () => ({ gaps: [] }))

  const response = await send(body())

  assert.equal(response.status, 503)
  assert.deepEqual(response.body, { reason: 'bad_answer' })
})

test('high effort streams with room for thinking', async () => {
  const seen = []
  const askClaude = createAskClaude(() => ({
    messages: {
      stream: params => {
        seen.push(params)
        return {
          finalMessage: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"ok":true}' }] })
        }
      }
    }
  }))

  const request = { apiKey: 'k', model: MODELS[0], system: 's', input: 'i', schema: {}, timeoutMs: 100 }
  const result = await askClaude({ ...request, effort: 'high' })

  assert.deepEqual(result, { ok: true })
  assert.equal(seen[0].max_tokens, 32000)
  assert.equal(seen[0].output_config.effort, 'high')
  assert.equal(seen[0].thinking, undefined)
})

test('a corrected card longer than a typed answer is taken whole', async t => {
  const { send, calls } = await start(t, () => ({ summaries: summaries(), gaps: [] }))
  const card = `${'א'.repeat(2400)} סוף`

  const { status } = await send(body({ offer: { answer: card } }))

  assert.equal(status, 200)
  assert.ok(calls[0].input.includes(card))
})
