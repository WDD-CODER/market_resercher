import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { createApp } from '../src/app.js'
import { readConfig } from '../config.js'
import { createMemorySettingsStore, createMongoSettingsStore } from '../services/settings-store.js'

const env = { CLAUDE_KEY_MAIN: 'secret-main-value', CLAUDE_KEY_SPARE: 'secret-spare-value', CLAUDE_KEY_EMPTY: '' }

async function start(t, { askClaude = async () => ({ ok: true }), config = readConfig(env) } = {}) {
  const calls = []
  const app = createApp({
    config,
    askClaude: async request => {
      calls.push(request)
      return askClaude(request)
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
  const send = async (method, path, body) => {
    const response = await fetch(`${url}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: body && JSON.stringify(body)
    })
    return { status: response.status, body: await response.json() }
  }
  return { calls, send }
}

test('settings never return a key', async t => {
  const { send } = await start(t)

  const { status, body } = await send('GET', '/settings')

  assert.equal(status, 200)
  assert.deepEqual(body, {
    keyNames: ['MAIN', 'SPARE'],
    activeKey: 'MAIN',
    model: 'claude-sonnet-5-6',
    models: ['claude-sonnet-5-6', 'claude-opus-5-6'],
    usedToday: 0,
    dailyLimit: 60
  })
  const saved = await send('PUT', '/settings', { activeKey: 'SPARE', model: 'claude-sonnet-5-6' })
  assert.ok(!JSON.stringify([body, saved.body]).includes('secret'))
})

test('the chosen key and model are used, and null switches the AI off', async t => {
  const { send, calls } = await start(t)

  assert.equal((await send('PUT', '/settings', { activeKey: 'SPARE', model: 'claude-sonnet-5-6' })).status, 200)
  assert.deepEqual((await send('POST', '/settings/test')).body, { ok: true, reason: '' })
  assert.equal(calls[0].apiKey, 'secret-spare-value')
  assert.equal(calls[0].model, 'claude-sonnet-5-6')

  await send('PUT', '/settings', { activeKey: null, model: 'claude-sonnet-5-6' })
  assert.equal((await send('GET', '/settings')).body.activeKey, null)
  assert.deepEqual((await send('POST', '/settings/test')).body, { ok: false, reason: 'off' })
  assert.equal(calls.length, 1)
})

test('an unknown key name returns 400', async t => {
  const { send } = await start(t)

  for (const body of [
    { activeKey: 'OTHER', model: 'claude-opus-5-6' },
    { activeKey: 'constructor', model: 'claude-opus-5-6' },
    { activeKey: 'MAIN', model: 'another-model' },
    { model: 'claude-opus-5-6' },
    {}
  ]) {
    assert.equal((await send('PUT', '/settings', body)).status, 400, JSON.stringify(body))
  }
})

test('a test that fails says why', async t => {
  const { send } = await start(t, {
    askClaude: async () => {
      throw Object.assign(new Error('no'), { reason: 'bad_key' })
    }
  })

  assert.deepEqual((await send('POST', '/settings/test')).body, { ok: false, reason: 'bad_key' })
})

test('the daily limit comes from AI_DAILY_LIMIT', () => {
  assert.equal(readConfig({ AI_DAILY_LIMIT: '5' }).aiDailyLimit, 5)
  assert.equal(readConfig({ AI_DAILY_LIMIT: '0' }).aiDailyLimit, 0)
  assert.equal(readConfig({ AI_DAILY_LIMIT: 'many' }).aiDailyLimit, 60)
})

async function storeBehaves(store) {
  const day = `test-${randomUUID()}`
  assert.equal(await store.usedOn(day), 0)
  const taken = await Promise.all([1, 2, 3].map(() => store.take(day, 2)))
  assert.deepEqual(taken.sort(), [false, true, true])
  assert.equal(await store.usedOn(day), 2)
  assert.equal(await store.take(`${day}-none`, 0), false)

  await store.saveChoice({ activeKey: null, model: 'claude-sonnet-5-6' })
  assert.deepEqual(await store.choice(), { activeKey: null, model: 'claude-sonnet-5-6' })
}

test('the memory store counts and keeps the choice', () => storeBehaves(createMemorySettingsStore()))

const mongoUri = process.env.MONGODB_TEST_URI
test('the Mongo store counts and keeps the choice', { skip: !mongoUri }, async t => {
  const client = await new MongoClient(mongoUri).connect()
  t.after(() => client.close())
  await storeBehaves(createMongoSettingsStore(client.db()))
})
