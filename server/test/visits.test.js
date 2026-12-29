import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { createApp } from '../src/app.js'
import { readConfig } from '../config.js'
import { createMemoryVisitStore, createMongoVisitStore } from '../services/visit-store.js'
import { validateVisit } from '../utils/validate-visit.js'

function makeVisit(change = {}) {
  const stepId = randomUUID()
  const problemId = randomUUID()
  return {
    id: randomUUID(),
    revision: 0,
    createdAt: '2027-01-01T10:00:00.000Z',
    updatedAt: '2027-01-01T10:00:00.000Z',
    lang: 'he',
    cursor: { stage: 'business', prompt: 0, problem: 0, step: 0, question: '' },
    business: {
      name: 'מאפיית השכונה',
      contact: '',
      phone: '',
      kind: 'מאפייה',
      people: 4,
      tools: ['whatsapp', 'paper'],
      averageSale: null,
      hourlyCost: 80,
      aiConsent: true
    },
    prompts: [{
      id: 'slow-reply',
      title: 'לקוחות שמחכים לתשובה',
      question: 'כמה זמן עד לתשובה?',
      choices: [{ id: 'minutes', label: 'כמה דקות', drawing: 'now', isProblem: false }]
    }],
    hunt: [{ promptId: 'slow-reply', isProblem: true, choice: 'day', note: '', timesLastMonth: null, bother: 2 }],
    problems: [{
      id: problemId,
      promptId: 'slow-reply',
      title: 'לקוחות שמחכים לתשובה',
      trigger: '',
      steps: [{
        id: stepId,
        text: 'בודקים מחיר',
        who: 'me',
        tool: null,
        kind: 'lookup',
        activeMinutes: 10,
        waitMinutes: 1440,
        customerWaiting: true,
        lookedFor: '',
        typedTwice: false,
        decision: '',
        group: null
      }],
      exception: '',
      exceptionsLastMonth: null,
      lossesLastMonth: 0,
      casesPerMonth: 12,
      ease: 2,
      info: 2,
      safety: 3
    }],
    finding: {
      problemId,
      stepId,
      headline: 'ההצעות מחכות יומיים',
      before: '',
      after: '',
      sources: ['slow-reply'],
      edited: false,
      nextMeeting: null
    },
    ...change
  }
}

async function start(t, visits) {
  const server = createApp({ config: readConfig({}), visits }).listen(0)
  t.after(() => server.close())
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://localhost:${server.address().port}/api/v1`

  const login = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: '246810' })
  })
  const { accessToken } = await login.json()

  const call = (method, path, body, token = accessToken) => fetch(`${base}/visits${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body && JSON.stringify(body)
  })
  const put = (visit, baseRevision, mutationId = randomUUID()) =>
    call('PUT', `/${visit.id}`, { visit, baseRevision, mutationId })

  return { call, put }
}

/* A clock that moves on every write, so the order of the list is certain. */
function ticking() {
  let time = Date.parse('2027-01-01T12:00:00.000Z')
  return () => (time += 1000)
}

const stores = [{ name: 'memory', open: async () => createMemoryVisitStore({ now: ticking() }) }]

if (process.env.MONGODB_TEST_URI) {
  stores.push({
    name: 'mongo',
    open: async t => {
      const client = await new MongoClient(process.env.MONGODB_TEST_URI).connect()
      const db = client.db(`visits_test_${randomUUID().slice(0, 8)}`)
      t.after(async () => {
        await db.dropDatabase()
        await client.close()
      })
      return createMongoVisitStore(db, { now: ticking() })
    }
  })
}

for (const store of stores) {
  test(`${store.name}: create, read, list, delete`, async t => {
    const api = await start(t, await store.open(t))
    const first = makeVisit()
    const second = makeVisit()

    const created = await api.put(first, 0)
    assert.equal(created.status, 200)
    const saved = await created.json()
    assert.equal(saved.revision, 1)
    await api.put(second, 0)

    const read = await api.call('GET', `/${first.id}`)
    assert.equal(read.status, 200)
    assert.deepEqual(await read.json(), { ...first, revision: 1, updatedAt: saved.updatedAt })

    const list = await (await api.call('GET', '')).json()
    assert.deepEqual(list.map(entry => entry.id), [second.id, first.id])
    assert.deepEqual(list[1], {
      id: first.id,
      businessName: 'מאפיית השכונה',
      businessKind: 'מאפייה',
      stage: 'business',
      updatedAt: saved.updatedAt
    })

    assert.equal((await api.call('DELETE', `/${first.id}`)).status, 204)
    assert.equal((await api.call('DELETE', `/${first.id}`)).status, 204)
    assert.equal((await api.call('GET', `/${first.id}`)).status, 404)
  })

  test(`${store.name}: a conversation's kind of business is in the list`, async t => {
    const api = await start(t, await store.open(t))
    const visit = makeVisit()
    visit.business.kind = ''
    const lists = { searchTopics: [], entries: [], clues: [], theories: [], insights: [] }
    const words = { telling: 'נגרות', area: '', kind: 'נגרות', understood: '', brief: '' }
    visit.interview = { ...words, ...lists, round: 0, result: null }
    assert.equal((await api.put(visit, 0)).status, 200)
    const [summary] = await (await api.call('GET', '')).json()
    assert.equal(summary.businessKind, 'נגרות')
  })

  test(`${store.name}: an update raises the revision`, async t => {
    const api = await start(t, await store.open(t))
    const visit = makeVisit()
    await api.put(visit, 0)
    visit.cursor.stage = 'hunt'
    assert.equal((await (await api.put(visit, 1)).json()).revision, 2)
    assert.equal((await (await api.call('GET', `/${visit.id}`)).json()).cursor.stage, 'hunt')
  })

  test(`${store.name}: the same mutation sent twice returns the same revision`, async t => {
    const api = await start(t, await store.open(t))
    const visit = makeVisit()
    for (const baseRevision of [0, 1]) {
      const mutationId = randomUUID()
      const first = await api.put(visit, baseRevision, mutationId)
      const again = await api.put(visit, baseRevision, mutationId)
      assert.equal(again.status, 200)
      assert.deepEqual(await again.json(), await first.json())
    }
  })

  test(`${store.name}: an older baseRevision returns 409 with the current visit`, async t => {
    const api = await start(t, await store.open(t))
    const visit = makeVisit()
    await api.put(visit, 0)
    await api.put({ ...visit, lang: 'en' }, 1)

    for (const baseRevision of [1, 0]) {
      const res = await api.put(visit, baseRevision)
      assert.equal(res.status, 409)
      const { current } = await res.json()
      assert.equal(current.revision, 2)
      assert.equal(current.lang, 'en')
      assert.equal('_id' in current || 'lastMutationId' in current, false)
    }
  })

  test(`${store.name}: updating a deleted visit returns 404`, async t => {
    const api = await start(t, await store.open(t))
    const visit = makeVisit()
    await api.put(visit, 0)
    await api.call('DELETE', `/${visit.id}`)
    assert.equal((await api.put(visit, 1)).status, 404)
    assert.equal((await api.call('GET', `/${visit.id}`)).status, 404)
  })

  test(`${store.name}: an unknown field returns 400`, async t => {
    const api = await start(t, await store.open(t))
    const visit = makeVisit()
    visit.business.extra = 'x'
    const res = await api.put(visit, 0)
    assert.equal(res.status, 400)
    assert.deepEqual(await res.json(), { errors: ['business.extra'] })
    assert.equal((await api.call('GET', `/${visit.id}`)).status, 404)
  })
}

test('no token returns 401 on every route', async t => {
  const api = await start(t, createMemoryVisitStore())
  const visit = makeVisit()
  const routes = [['GET', ''], ['GET', `/${visit.id}`], ['PUT', `/${visit.id}`], ['DELETE', `/${visit.id}`]]
  for (const [method, path] of routes) {
    for (const token of ['', 'not-a-token']) {
      const res = await api.call(method, path, method === 'PUT' ? { visit, baseRevision: 0 } : undefined, token)
      assert.equal(res.status, 401, `${method} ${path}`)
      assert.deepEqual(await res.json(), { error: 'unauthorized' })
    }
  }
})

test('a write with a wrong envelope returns 400 and names it', async t => {
  const api = await start(t, createMemoryVisitStore())
  const visit = makeVisit()

  const res = await api.call('PUT', `/${visit.id}`, { visit, baseRevision: -1 })
  assert.equal(res.status, 400)
  assert.deepEqual(await res.json(), { errors: ['baseRevision', 'mutationId'] })

  const other = await api.call('PUT', `/${randomUUID()}`, { visit, baseRevision: 0, mutationId: randomUUID() })
  assert.equal(other.status, 400)
  assert.deepEqual(await other.json(), { errors: ['id'] })
})

test('a complete visit and an empty new one are valid', () => {
  assert.deepEqual(validateVisit(makeVisit()), [])
  assert.deepEqual(validateVisit(makeVisit({ prompts: [], hunt: [], problems: [], finding: null })), [])
})

test('every broken limit is named by its path', () => {
  const visit = makeVisit({ id: '1' })
  const [problem] = visit.problems
  visit.business.name = 'a'.repeat(2001)
  visit.business.people = -1
  visit.business.hourlyCost = Infinity
  problem.steps[0].id = 'step-1'
  problem.steps[0].kind = 'other'
  problem.ease = 4
  delete problem.title
  assert.deepEqual(validateVisit(visit), [
    'id',
    'business.name',
    'business.people',
    'business.hourlyCost',
    'problems[0].title',
    'problems[0].steps[0].id',
    'problems[0].steps[0].kind',
    'problems[0].ease'
  ])
})

test('lists longer than their limit are refused', () => {
  const visit = makeVisit()
  const times = (count, value) => Array.from({ length: count }, () => structuredClone(value))
  const [problem] = visit.problems
  problem.steps = times(21, problem.steps[0])
  assert.deepEqual(validateVisit(visit), ['problems[0].steps'])

  problem.steps.length = 20
  visit.problems = times(4, problem)
  visit.hunt = times(13, visit.hunt[0])
  visit.prompts = times(13, visit.prompts[0])
  assert.deepEqual(validateVisit(visit), ['prompts', 'hunt', 'problems'])
})

test('a value that is not a visit is refused', () => {
  for (const value of [undefined, null, 'visit', []]) assert.deepEqual(validateVisit(value), ['visit'])
  assert.deepEqual(validateVisit(JSON.parse('{"__proto__":1}')).includes('__proto__'), true)
})

test('a finding may carry the mark of its AI wording', () => {
  const visit = makeVisit()
  visit.finding.basis = 'k3f9'
  assert.deepEqual(validateVisit(visit), [])
})
