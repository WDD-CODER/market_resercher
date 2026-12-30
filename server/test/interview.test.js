import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { readConfig } from '../config.js'
import { createSearchClaude } from '../services/claude.js'
import { applyChanges } from '../services/interview/interview.js'

const config = readConfig({ CLAUDE_KEY_MAIN: 'secret-key-value' })
const TELLING = 'נגרות, מטבחים בהזמנה. תמיד באיחור'

const ask = (n, change = {}) => ({
  from: 'תמיד באיחור',
  lens: 'late',
  purpose: 'לגלות מה מעכב',
  question: `מה עיכב את המטבח האחרון, ${n}?`,
  kind: 'choice',
  unit: '',
  choices: [
    { label: 'עבודה קטנה', drawing: 'repair' },
    { label: 'חומר שחסר', drawing: 'goods' }
  ],
  ...change
})
const round = (count, change = {}) => ({
  clues: [{ words: 'תמיד באיחור', couldMean: 'small jobs', asked: false }],
  theories: [{ claim: 'c', evidence: 'e', worthAMonth: 'w', missing: 'm' }],
  drafts: [],
  insight: 'נראה שהמדפים עוצרים את המטבחים',
  questions: Array.from({ length: count }, (_, i) => ask(i + 1)),
  ...change
})
const leak = (title, change = {}) => ({
  title,
  proof: ['תמיד באיחור'],
  how: 'המדף נכנס באמצע המטבח.',
  sum: '6 עבודות × 6 שעות',
  worth: '36 שעות בחודש',
  sure: 'follows',
  firstStep: 'לרכז ליום אחד.',
  kindOfSolution: 'new habit',
  ...change
})
const finding = (change = {}) => ({
  candidates: [],
  leaks: [leak('עבודות קטנות אוכלות את המטבחים'), leak('התשלום האחרון מחכה'), leak('שינויים בלי מחיר')],
  notNoticed: 'חשבתם שהנגר איטי.',
  move: { what: ['יום אחד לעבודות קטנות'], build: 'לוח שבועי', stays: 'ההחלטה' },
  readyNow: { title: 'הודעה', content: 'שלום, עבודות קטנות אצלנו ביום שלישי.' },
  compare: { text: 'נתון מהענף', url: 'https://trade.example/a' },
  leaveAlone: 'השיחה עם האדריכלית',
  checkFirst: 'כמה ימים הלכו על מדפים',
  ...change
})
const visit = (change = {}) => ({
  telling: TELLING,
  area: 'השפלה',
  kind: 'נגרות מטבחים',
  brief: 'A source: https://trade.example/a',
  clues: [],
  theories: [],
  insights: [],
  said: [{ question: 'כמה מטבחים בחודש?', answer: '3', lens: '' }],
  ...change
})

async function serve(t, answer, { search = async () => 'brief' } = {}) {
  const seen = []
  const app = createApp({
    config,
    askClaude: async request => {
      seen.push(request)
      return answer
    },
    searchClaude: search
  })
  const server = app.listen(0)
  t.after(() => server.close())
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://localhost:${server.address().port}/api/v1`
  const headers = { 'Content-Type': 'application/json' }
  const login = await fetch(`${base}/auth/login`, { method: 'POST', headers, body: '{"passcode":"246810"}' })
  headers.Authorization = `Bearer ${(await login.json()).accessToken}`
  const post = async (path, body) => {
    const reply = await fetch(`${base}/interview${path}`, { method: 'POST', headers, body: JSON.stringify({ consent: true, ...body }) })
    return { status: reply.status, body: await reply.json() }
  }
  return { post, seen }
}

test('the telling gives the kind of business and up to three questions', async t => {
  const { post, seen } = await serve(t, {
    kind: 'נגרות מטבחים',
    area: '',
    searchTopics: ['kitchen carpentry delays'],
    understood: 'כל מטבח ממלא את הסדנה.',
    questions: [1, 2, 3, 4].map(n => ask(n))
  })
  const { status, body } = await post('/start', { telling: TELLING, area: 'השפלה' })
  assert.equal(status, 200)
  assert.equal(body.area, 'השפלה')
  assert.equal(body.questions.length, 3)
  assert.equal(body.questions[0].part, 'map')
  assert.match(seen[0].input, /תמיד באיחור/)
})

test('a round leaves out what was asked and what cannot be shown', async t => {
  const answer = round(0, {
    questions: [ask(1, { question: 'כמה מטבחים בחודש?' }), ask(2, { choices: [] }), ask(3), ask(4), ask(5), ask(6), ask(7)]
  })
  const { post } = await serve(t, answer)
  const { body } = await post('/round', { visit: visit(), round: 1 })
  assert.deepEqual(body.questions.map(entry => entry.question.at(-2)), ['3', '4', '5', '6'])
  assert.equal(body.insight, '', 'nothing to see yet in the first round')
})

test('a later round shows what we begin to see, once', async t => {
  const { post } = await serve(t, round(3))
  const first = await post('/round', { visit: visit(), round: 2 })
  assert.equal(first.body.insight, 'נראה שהמדפים עוצרים את המטבחים')
  const again = await post('/round', { visit: visit({ insights: [first.body.insight] }), round: 3 })
  assert.equal(again.body.insight, '')
})

test('the last check may ask nothing, another round may not', async t => {
  const { post } = await serve(t, round(0))
  assert.equal((await post('/round', { visit: visit(), round: 4 })).status, 200)
  assert.deepEqual(await post('/round', { visit: visit(), round: 2 }), { status: 503, body: { reason: 'bad_answer' } })
})

test('a source is shown only when the search found it', async t => {
  const found = await serve(t, finding())
  assert.equal((await found.post('/draft', { visit: visit() })).body.compare.url, 'https://trade.example/a')
  const made = await serve(t, finding({ compare: { text: 'נתון', url: 'https://made.up/x' } }))
  assert.equal((await made.post('/draft', { visit: visit() })).body.compare, null)
})

test('an English note never reaches the owner as a figure', async t => {
  const { post } = await serve(t, finding({ leaks: [leak('עבודות קטנות אוכלות את המטבחים', { worth: 'unknown' })] }))
  const { body } = await post('/draft', { visit: visit() })
  assert.equal(body.leaks[0].worth, '')
  assert.equal(body.leaks[0].solution, 'habit')
})

test('the words of the owner come without quote marks around them', async t => {
  const proof = ['"תמיד באיחור"', '״בד״כ לא מסכמים״', 'אמר "לא"']
  const { post } = await serve(t, finding({ leaks: [leak('עבודות קטנות', { proof })] }))
  const draft = (await post('/draft', { visit: visit() })).body
  assert.deepEqual(draft.leaks[0].proof, ['תמיד באיחור', 'בד״כ לא מסכמים', 'אמר "לא"'])
  const edit = await serve(t, { changes: [{ field: 'proof', old: 'תמיד באיחור', new: '״באיחור״', why: 'short' }] })
  const { body } = await edit.post('/result', { visit: visit(), draft })
  assert.equal(body.leaks[0].proof[0], 'באיחור')
})

test('the editor changes wording only', async t => {
  const { post } = await serve(t, finding())
  const draft = (await post('/draft', { visit: visit() })).body
  const edit = await serve(t, {
    changes: [
      { field: 'title', old: 'עבודות קטנות אוכלות את המטבחים', new: 'במטבח האחרון, מדף אחד עצר הכול', why: 'one case' },
      { field: 'sure', old: 'follows', new: 'said', why: 'no' },
      { field: 'proof', old: 'תמיד באיחור', new: '', why: 'not said' }
    ]
  })
  const { body } = await edit.post('/result', { visit: visit(), draft })
  assert.equal(body.leaks[0].title, 'במטבח האחרון, מדף אחד עצר הכול')
  assert.equal(body.leaks[0].sure, 'follows')
  assert.deepEqual(body.leaks[0].proof, [])
  assert.equal(body.compare.url, 'https://trade.example/a')
})

test('a replacement with a dollar sign is taken as it is', () => {
  assert.equal(applyChanges('מחיר א', [{ old: 'א', new: '$& ב' }]), 'מחיר $& ב')
})

test('a broken request is refused before the AI is asked', async t => {
  const { post, seen } = await serve(t, round(4))
  assert.equal((await post('/start', { telling: ' ', area: '' })).status, 400)
  assert.equal((await post('/round', { visit: visit({ said: 'x' }), round: 1 })).status, 400)
  assert.equal((await post('/round', { visit: visit(), round: 9 })).status, 400)
  assert.equal((await post('/round', { visit: visit(), round: 1, consent: false })).status, 400)
  assert.equal(seen.length, 0)
})

test('the search is taken up again after a pause and only the last text is kept', async () => {
  const replies = [
    { stop_reason: 'pause_turn', content: [{ type: 'text', text: 'looking' }] },
    {
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: 'let me see' }, { type: 'web_search_tool_result' }, { type: 'text', text: 'brief' }]
    }
  ]
  const sent = []
  const search = createSearchClaude(() => ({
    messages: {
      stream: params => {
        sent.push(params.messages.length)
        return { finalMessage: async () => replies.shift() }
      }
    }
  }))
  assert.equal(await search({ apiKey: 'k', model: 'm', system: 's', input: 'i', timeoutMs: 1000 }), 'brief')
  assert.deepEqual(sent, [1, 2])
})
