import { AiError, DATA_RULE, dataBlock, objectOf } from './claude.js'

const TIME_LIMIT_MS = 20000
const MAX_SENTENCE = 200
const MAX_TITLE = 60
const DAY_MINUTES = 1440

const string = { type: 'string' }
const score = { type: 'integer', enum: [1, 2, 3] }

const SCHEMA = objectOf({
  headline: string,
  before: string,
  after: string,
  sources: { type: 'array', items: string },
  scores: objectOf({ ease: score, info: score, safety: score }),
  problemTitle: string
})

const SYSTEM = `You word the finding of a short interview with a business owner, in Hebrew, in plural address.
The first problem of the list is the one the finding is about. Write:
- headline: one specific sentence that says what to fix first and why, up to ${MAX_SENTENCE} characters
- before: how this works today, one full sentence of at least five words: who does what, for how long and what
  waits after it
- after: how it could work, one short sentence; what goes to a customer is sent only after a person approves it
- problemTitle: a short name of the problem, up to ${MAX_TITLE} characters
- sources: the ids of the steps (steps[].id) and hunt answers (hunt[].promptId) that your claims come from
- scores for the first problem, each 1 to 3, 3 is best: ease (how simple the fix is to build), info (whether what the
  fix needs already exists somewhere), safety (how little harm a mistake does)
Rules: claim only what the answers say. Write no number that is not in the data, and no hours or money you worked out
yourself. Say "problem" and "solution"; do not mention AI.
${DATA_RULE}`

/* The fields the AI may see; anything else in the request stays here. */
const STEP_FIELDS = [
  'id', 'text', 'who', 'tool', 'kind', 'activeMinutes', 'waitMinutes', 'customerWaiting', 'lookedFor', 'typedTwice',
  'decision'
]
const PROBLEM_FIELDS = [
  'promptId', 'title', 'trigger', 'told', 'probes', 'exception', 'exceptionsLastMonth', 'lossesLastMonth', 'casesPerMonth'
]
const HUNT_FIELDS = ['promptId', 'isProblem', 'choice', 'note', 'timesLastMonth', 'bother']

const pick = (value, fields) => Object.fromEntries(fields.map(field => [field, value[field]]))

/* The wait also in hours and days, so that "two days" is a number the answer may use. */
function stepData(step) {
  const { waitMinutes } = step
  const data = pick(step, STEP_FIELDS)
  if (waitMinutes >= 60) data.waitHours = Math.round(waitMinutes / 60)
  if (waitMinutes >= DAY_MINUTES) data.waitDays = Math.round(waitMinutes / DAY_MINUTES)
  return data
}

function findingData({ kind, problems, hunt }) {
  return {
    kind,
    problems: problems.map(problem => ({ ...pick(problem, PROBLEM_FIELDS), steps: problem.steps.map(stepData) })),
    hunt: hunt.map(entry => pick(entry, HUNT_FIELDS))
  }
}

const numbersIn = text => (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map(number => Number(number.replace(/,/g, '')))

/* Every number the owner or the app gave; ids are not figures. */
function numbersOf(value, found = new Set()) {
  if (typeof value === 'number') found.add(value)
  else if (typeof value === 'string') numbersIn(value).forEach(number => found.add(number))
  else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (key !== 'id' && key !== 'promptId') numbersOf(entry, found)
    }
  }
  return found
}

function isUsable(answer, data) {
  const texts = [
    [answer?.headline, MAX_SENTENCE],
    [answer?.before, MAX_SENTENCE],
    [answer?.after, MAX_SENTENCE],
    [answer?.problemTitle, MAX_TITLE]
  ]
  if (!texts.every(([text, max]) => typeof text === 'string' && text.trim() && text.length <= max)) return false

  const { sources, scores } = answer
  const ids = new Set([
    ...data.problems.flatMap(problem => problem.steps.map(step => step.id)),
    ...data.hunt.map(entry => entry.promptId)
  ])
  if (!Array.isArray(sources) || !sources.length || !sources.every(source => ids.has(source))) return false
  if (![scores?.ease, scores?.info, scores?.safety].every(value => [1, 2, 3].includes(value))) return false

  const known = numbersOf(data)
  return texts.every(([text]) => numbersIn(text).every(number => known.has(number)))
}

/** The wording of the finding and three proposed scores, when every claim has a source. */
export async function writeFinding({ ask, ...request }) {
  const data = findingData(request)
  const answer = await ask({ system: SYSTEM, input: dataBlock(data), schema: SCHEMA, timeoutMs: TIME_LIMIT_MS })
  if (!isUsable(answer, data)) throw new AiError('bad_answer')

  const { headline, before, after, sources, scores, problemTitle } = answer
  const { ease, info, safety } = scores
  return { headline, before, after, sources, scores: { ease, info, safety }, problemTitle }
}

const EARLY_SCHEMA = objectOf({ headline: string, told: string, solution: string, unknown: string })

const EARLY_SYSTEM = `A short interview with a business owner stopped early. Word a preliminary finding in Hebrew, in
plural address, about the one problem given:
- headline: one sentence that says where to start, up to ${MAX_SENTENCE} characters
- told: what the owner told about it, one short sentence
- solution: a possible solution, one short sentence
- unknown: what is still unknown, one short sentence
Rules: claim only what the answers say. Write no hours, no money and no number that is not in the data. Say "problem" and
"solution"; do not mention AI.
${DATA_RULE}`

const MONEY = /₪|שקל|ש(?:["״”“]|''|׳׳)ח/
const HOURS = /\d+(?:[.,]\d+)*\s*(?:שעות|שעה)/g

const ANSWER_FIELDS = ['title', 'choice', 'note', 'timesLastMonth', 'bother']

/** The wording of the preliminary finding; it holds no hours and no money. */
export async function writeEarlyFinding({ ask, kind, answer: told }) {
  const data = { kind, problem: pick(told, ANSWER_FIELDS) }
  const reply = await ask({
    system: EARLY_SYSTEM,
    input: dataBlock(data),
    schema: EARLY_SCHEMA,
    timeoutMs: TIME_LIMIT_MS
  })

  const texts = [reply?.headline, reply?.told, reply?.solution, reply?.unknown]
  const isText = text => typeof text === 'string' && text.trim() !== '' && text.length <= MAX_SENTENCE
  if (!texts.every(isText)) throw new AiError('bad_answer')

  const known = numbersOf(data)
  const said = JSON.stringify(data)
  const clean = text =>
    !MONEY.test(text) &&
    numbersIn(text).every(number => known.has(number)) &&
    (text.match(HOURS) ?? []).every(hours => said.includes(hours))
  if (!texts.every(clean)) throw new AiError('bad_answer')

  const { headline, unknown, solution } = reply
  return { headline, told: reply.told, solution, unknown }
}
