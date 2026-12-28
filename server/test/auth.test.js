import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { readConfig } from '../config.js'
import { hashPasscode, verifyPasscode } from '../utils/passcode.js'

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
const PASSCODE = '135790'
const config = readConfig({ PASSCODE_HASH: hashPasscode(PASSCODE), SESSION_SECRET: 'test-secret' })

async function start(t, options = {}) {
  const clock = { time: Date.now() }
  const server = createApp({ config, now: () => clock.time, ...options }).listen(0)
  t.after(() => server.close())
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://localhost:${server.address().port}`

  const post = (path, { body, cookie, headers } = {}) => fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
  })
  const login = passcode => post('/api/v1/auth/login', { body: { passcode } })
  const signIn = async () => (await login(PASSCODE)).headers.getSetCookie()[0].split(';')[0]
  const refresh = cookie => post('/api/v1/auth/refresh', { cookie })

  return { base, clock, post, login, signIn, refresh }
}

test('login with the right passcode returns a token and an HttpOnly cookie', async t => {
  const api = await start(t)
  const res = await api.login(PASSCODE)
  assert.equal(res.status, 200)
  assert.equal((await res.json()).accessToken.split('.').length, 3)

  const cookie = res.headers.getSetCookie()[0]
  assert.match(cookie, /HttpOnly/)
  assert.match(cookie, /SameSite=Strict/)
  assert.match(cookie, /Path=\/api\/v1\/auth/)
  assert.doesNotMatch(cookie, /Secure/)
})

test('wrong passcode returns 401', async t => {
  const api = await start(t)
  const res = await api.login('000000')
  assert.equal(res.status, 401)
  assert.deepEqual(await res.json(), { error: 'wrong_passcode' })
})

test('sixth attempt after five wrong ones returns 429 even with the right passcode', async t => {
  const api = await start(t)
  for (let i = 0; i < 5; i++) assert.equal((await api.login('000000')).status, 401)
  const res = await api.login(PASSCODE)
  assert.equal(res.status, 429)
  assert.deepEqual(await res.json(), { error: 'locked' })
})

test('a right passcode starts the count of wrong ones again', async t => {
  const api = await start(t)
  for (let i = 0; i < 4; i++) await api.login('000000')
  assert.equal((await api.login(PASSCODE)).status, 200)
  assert.equal((await api.login('000000')).status, 401)
  assert.equal((await api.login(PASSCODE)).status, 200)
})

test('one address gets ten tries per 15 minutes', async t => {
  const api = await start(t)
  for (let i = 0; i < 10; i++) assert.equal((await api.login(PASSCODE)).status, 200)
  const res = await api.login(PASSCODE)
  assert.equal(res.status, 429)
  assert.deepEqual(await res.json(), { error: 'locked' })
})

test('an existing session refreshes while login is locked', async t => {
  const api = await start(t)
  const cookie = await api.signIn()
  for (let i = 0; i < 5; i++) await api.login('000000')
  assert.equal((await api.login(PASSCODE)).status, 429)

  const res = await api.refresh(cookie)
  assert.equal(res.status, 200)
  assert.ok((await res.json()).accessToken)
})

test('login opens again after 15 minutes', async t => {
  const api = await start(t)
  for (let i = 0; i < 5; i++) await api.login('000000')
  api.clock.time += 15 * MINUTE - 1
  assert.equal((await api.login(PASSCODE)).status, 429)
  api.clock.time += 1
  assert.equal((await api.login(PASSCODE)).status, 200)
})

test('refresh after logout returns 401', async t => {
  const api = await start(t)
  const cookie = await api.signIn()
  const out = await api.post('/api/v1/auth/logout', { cookie })
  assert.equal(out.status, 204)
  assert.match(out.headers.getSetCookie()[0], /Expires=Thu, 01 Jan 1970/)
  assert.equal((await api.refresh(cookie)).status, 401)
})

test('refresh without a cookie returns 401', async t => {
  const api = await start(t)
  assert.equal((await api.refresh()).status, 401)
})

test('each use of a session extends it by 30 days', async t => {
  const api = await start(t)
  const cookie = await api.signIn()
  api.clock.time += 29 * DAY
  const first = await api.refresh(cookie)
  assert.equal(first.status, 200)
  assert.ok(first.headers.getSetCookie()[0].startsWith(`${cookie};`))
  api.clock.time += 29 * DAY
  assert.equal((await api.refresh(cookie)).status, 200)
})

test('a session unused for 30 days returns 401', async t => {
  const api = await start(t)
  const cookie = await api.signIn()
  api.clock.time += 30 * DAY
  assert.equal((await api.refresh(cookie)).status, 401)
})

test('production config without SESSION_SECRET throws and names it', () => {
  const env = { NODE_ENV: 'production', MONGODB_URI: 'mongodb://localhost/app', PASSCODE_HASH: config.passcodeHash }
  assert.throws(() => readConfig(env), /SESSION_SECRET/)
  assert.throws(() => readConfig({ NODE_ENV: 'production' }), /MONGODB_URI, SESSION_SECRET, PASSCODE_HASH/)
})

test('production never accepts the development passcode', async t => {
  const env = { NODE_ENV: 'production', MONGODB_URI: 'mongodb://localhost/app', SESSION_SECRET: 'test-secret' }
  assert.throws(() => readConfig(env), /PASSCODE_HASH/)

  const production = readConfig({ ...env, PASSCODE_HASH: config.passcodeHash })
  const api = await start(t, { config: production })
  assert.equal((await api.login('246810')).status, 401)
  assert.match((await api.login(PASSCODE)).headers.getSetCookie()[0], /Secure/)
})

test('without settings the development passcode is 246810', async t => {
  const api = await start(t, { config: readConfig({}) })
  assert.equal((await api.login('246810')).status, 200)
})

test('a passcode hash is salted and verifies only its own text', () => {
  const hash = hashPasscode(PASSCODE)
  assert.notEqual(hash, hashPasscode(PASSCODE))
  assert.equal(verifyPasscode(PASSCODE, hash), true)
  assert.equal(verifyPasscode('000000', hash), false)
  assert.equal(verifyPasscode(PASSCODE, 'not-a-hash'), false)
  assert.equal(verifyPasscode(undefined, hash), false)
})

test('local app origins are allowed with credentials, outside production only', async t => {
  const api = await start(t)
  const headers = { Origin: 'http://localhost:4203' }
  const allowed = await fetch(`${api.base}/api/v1/auth/login`, { method: 'OPTIONS', headers })
  assert.equal(allowed.status, 204)
  assert.equal(allowed.headers.get('access-control-allow-origin'), headers.Origin)
  assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true')

  const other = await fetch(`${api.base}/api/v1/health`, { headers: { Origin: 'http://example.com' } })
  assert.equal(other.headers.get('access-control-allow-origin'), null)

  const env = { NODE_ENV: 'production', MONGODB_URI: 'mongodb://localhost/app', SESSION_SECRET: 's', PASSCODE_HASH: 'h' }
  const production = await start(t, { config: readConfig(env) })
  const res = await fetch(`${production.base}/api/v1/health`, { headers })
  assert.equal(res.headers.get('access-control-allow-origin'), null)
})

test('a broken or oversized body is refused without details', async t => {
  const api = await start(t)
  const broken = await api.post('/api/v1/auth/login', { body: '{' })
  assert.equal(broken.status, 400)
  assert.deepEqual(await broken.json(), { error: 'server_error' })

  const large = await api.post('/api/v1/auth/login', { body: { passcode: 'x'.repeat(300 * 1024) } })
  assert.equal(large.status, 413)
})
