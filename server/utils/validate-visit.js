/*
 * The shape of a `Visit`, as described in plans/002-visit-app-look.plan.md.
 * Each check adds the path of every value that breaks it.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_TEXT = 2000
/* A card of a subject: a whole answer, the tapped tools and two extra answers. */
const MAX_CARD = 2500

export const isUuid = value => typeof value === 'string' && UUID.test(value)

const rule = test => (value, path, errors) => {
  if (!test(value)) errors.push(path)
}

const uuid = rule(isUuid)
const textUpTo = max => rule(value => typeof value === 'string' && value.length <= max)
const text = textUpTo(MAX_TEXT)
const number = rule(value => Number.isFinite(value) && value >= 0)
const flag = rule(value => typeof value === 'boolean')
const oneOf = (...allowed) => rule(value => allowed.includes(value))

const nullable = check => (value, path, errors) => {
  if (value !== null) check(value, path, errors)
}

const list = (item, max = Infinity) => (value, path, errors) => {
  if (!Array.isArray(value) || value.length > max) return errors.push(path)
  value.forEach((entry, index) => item(entry, `${path}[${index}]`, errors))
}

const optional = check => (value, path, errors) => {
  if (value !== undefined) check(value, path, errors)
}

/* Known fields only, and every one of them present unless optional. */
const object = shape => (value, path, errors) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return errors.push(path || 'visit')
  const at = key => (path ? `${path}.${key}` : key)
  for (const [key, check] of Object.entries(shape)) check(value[key], at(key), errors)
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(shape, key)) errors.push(at(key))
  }
}

/* A question's own id: the ten general ones have names, the others are q1 to q12. */
const huntId = rule(value => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value))
const tool = oneOf('whatsapp', 'phone', 'email', 'paper', 'excel', 'system')
const score = oneOf(1, 2, 3)
const factId = oneOf('offer', 'arrival', 'journey', 'people', 'records', 'risk')

const business = object({
  name: text,
  contact: text,
  phone: text,
  kind: text,
  people: nullable(number),
  tools: list(tool),
  averageSale: nullable(number),
  hourlyCost: nullable(number),
  aiConsent: flag
})

const prompt = object({
  id: huntId,
  title: text,
  question: text,
  choices: list(object({ id: text, label: text, drawing: text, isProblem: flag })),
  topic: optional(text),
  purpose: optional(text),
  bankId: optional(nullable(text))
})

/* Ten questions and up to two more, each with its own id. */
const prompts = (value, path, errors) => {
  list(prompt, 12)(value, path, errors)
  if (!Array.isArray(value) || value.length > 12) return
  if (new Set(value.map(entry => entry?.id)).size !== value.length) errors.push(path)
}

const huntAnswer = object({
  promptId: huntId,
  isProblem: flag,
  choice: text,
  note: text,
  timesLastMonth: nullable(number),
  bother: score
})

const step = object({
  id: uuid,
  text,
  who: text,
  tool: nullable(tool),
  kind: oneOf('retype', 'chase', 'message', 'schedule', 'lookup', 'decide', 'human'),
  activeMinutes: nullable(number),
  waitMinutes: number,
  customerWaiting: flag,
  lookedFor: text,
  typedTwice: flag,
  decision: text,
  group: nullable(oneOf('now', 'prepare', 'people')),
  solution: optional(oneOf('prompt', 'assistant', 'automation'))
})

const helper = oneOf('me', 'team', 'outside', 'nobody', 'unknown')
const choices = list(object({ id: text, label: text, drawing: text, isProblem: flag }), 5)
const probe = object({ question: text, choices, choice: text, note: text })

const problem = object({
  id: uuid,
  promptId: huntId,
  title: text,
  trigger: text,
  steps: list(step, 20),
  exception: text,
  exceptionsLastMonth: nullable(number),
  lossesLastMonth: nullable(number),
  casesPerMonth: nullable(number),
  ease: score,
  info: score,
  safety: score,
  told: optional(text),
  probes: optional(list(probe, 2)),
  owner: optional(helper),
  access: optional(helper)
})

const finding = object({
  problemId: uuid,
  stepId: uuid,
  headline: text,
  before: text,
  after: text,
  sources: list(text),
  edited: flag,
  nextMeeting: nullable(text),
  basis: optional(text),
  partial: optional(flag)
})

/* The preliminary finding of a visit that stopped early. */
const early = object({ headline: text, told: text, solution: text, unknown: text, answers: number, worded: optional(flag) })

/* What the owner told about the business: one fact per subject, and up to two more questions. */
const profile = object({
  facts: list(object({ id: factId, answer: text, unknown: flag, summary: textUpTo(MAX_CARD), confirmed: flag }), 6),
  gaps: list(
    object({
      question: text,
      choices: list(object({ id: text, label: text, drawing: text, isProblem: flag }), 5),
      choice: text,
      factId
    }),
    2
  )
})

const longText = textUpTo(4000)
const notes = rule(value => Array.isArray(value) && value.length <= 12 && JSON.stringify(value).length <= 30000)

const talkResult = object({
  leaks: list(
    object({
      title: text,
      proof: list(text, 4),
      how: text,
      sum: text,
      worth: text,
      sure: oneOf('said', 'follows', 'check'),
      firstStep: text,
      solution: oneOf('prompt', 'assistant', 'automation', 'habit')
    }),
    // Three leaks and up to five pieces of work that come back.
    8
  ),
  notNoticed: text,
  move: object({ what: list(text, 5), build: text, stays: text }),
  readyNow: object({ title: text, content: longText }),
  compare: nullable(object({ text, url: text })),
  leaveAlone: text,
  checkFirst: text
})

/* The conversation that grows from the answers. */
const interview = object({
  telling: longText,
  area: text,
  kind: text,
  understood: text,
  searchTopics: list(text, 4),
  brief: textUpTo(8000),
  entries: list(
    object({
      id: uuid,
      part: oneOf('map', 'ask', 'check'),
      question: text,
      kind: oneOf('choice', 'number', 'story'),
      unit: text,
      choices: list(object({ id: text, label: text, drawing: text }), 6),
      lens: text,
      from: text,
      purpose: text,
      choice: text,
      note: text
    }),
    24
  ),
  round: number,
  clues: notes,
  theories: notes,
  insights: list(text, 6),
  result: nullable(talkResult)
})

const cursor = object({
  stage: oneOf('business', 'talk', 'result', 'know', 'hunt', 'choose', 'dig', 'review', 'finding', 'report'),
  prompt: number,
  problem: number,
  step: number,
  question: text
})

const visit = object({
  id: uuid,
  revision: number,
  createdAt: text,
  updatedAt: text,
  lang: oneOf('he', 'en'),
  cursor,
  stoppedAt: optional(nullable(cursor)),
  early: optional(nullable(early)),
  business,
  profile: optional(nullable(profile)),
  prompts,
  hunt: list(huntAnswer, 12),
  moreAsked: optional(flag),
  problems: list(problem, 3),
  finding: nullable(finding),
  interview: optional(nullable(interview))
})

export function validateVisit(value) {
  const errors = []
  visit(value, '', errors)
  return errors
}
