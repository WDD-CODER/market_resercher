import { Router } from 'express'
import { knowBusiness, SUBJECTS } from '../services/know-business.js'
import { makeQuestions } from '../services/make-questions.js'
import { moreQuestions } from '../services/more-questions.js'
import { probeProblem } from '../services/probe-problem.js'
import { splitSteps } from '../services/split-steps.js'
import { writeEarlyFinding, writeFinding } from '../services/write-finding.js'

/* A card of a subject: a whole answer, the tapped tools and two extra answers. */
const MAX_CARD = 2500
/* The business as described to the AI: six whole cards with their names. */
const MAX_KIND = 16000
/* Ten questions and up to two more. */
const MAX_QUESTIONS = 12
/* The case as the owner told it. */
const MAX_TOLD = 2000

const isKind = value => typeof value === 'string' && value.trim() !== '' && value.length <= MAX_KIND
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const listOf = (value, max) => Array.isArray(value) && value.length <= max && value.every(isObject)

const isFindingRequest = ({ kind, problems, hunt }) =>
  isKind(kind) &&
  listOf(problems, 3) &&
  problems.length > 0 &&
  problems.every(problem => listOf(problem.steps, 20)) &&
  listOf(hunt, MAX_QUESTIONS)

const isStepsRequest = ({ told }) => typeof told === 'string' && told.trim() !== '' && told.length <= MAX_TOLD

const isProbeRequest = ({ facts, problem }) =>
  isKnowRequest({ facts, people: null }) &&
  isObject(problem) &&
  typeof problem.title === 'string' &&
  typeof problem.told === 'string' &&
  problem.told.length <= MAX_TOLD &&
  listOf(problem.steps, 20)

const isEarlyRequest = ({ kind, answer }) =>
  isKind(kind) && isObject(answer) && typeof answer.title === 'string'

/* One entry for each of the six subjects, each once. */
const isKnowRequest = ({ facts, people }) =>
  (people === null || Number.isFinite(people)) &&
  listOf(facts, 6) &&
  facts.length === 6 &&
  new Set(facts.map(fact => fact.id)).size === 6 &&
  facts.every(
    ({ id, answer, unknown }) =>
      Object.hasOwn(SUBJECTS, id) &&
      typeof answer === 'string' &&
      answer.length <= MAX_CARD &&
      typeof unknown === 'boolean'
  )

const isMoreRequest = ({ facts, prompts, hunt }) =>
  isKnowRequest({ facts, people: null }) &&
  listOf(prompts, MAX_QUESTIONS) &&
  prompts.length > 0 &&
  prompts.every(
    ({ id, question, choices }) => typeof id === 'string' && typeof question === 'string' && listOf(choices, 5)
  ) &&
  listOf(hunt, MAX_QUESTIONS)

export function createAiRouter({ gate, questions, log }) {
  const router = Router()

  // Only the route, the time and the reason are logged, never what was sent or answered.
  const route = (path, isValid, run) => {
    router.post(path, async (req, res) => {
      const body = req.body ?? {}
      if (!isValid(body)) return res.status(400).json({ error: 'bad_request' })

      const started = Date.now()
      try {
        res.json(await run(body))
      } catch (error) {
        const reason = error.reason ?? 'failed'
        log({ event: 'ai', route: `/api/v1/ai${path}`, ms: Date.now() - started, reason })
        res.status(503).json({ reason })
      }
    })
  }

  route('/know', isKnowRequest, ({ facts, people }) => knowBusiness({ ask: gate.ask, facts, people }))
  route('/questions', isKnowRequest, async ({ facts, people }) => ({
    prompts: await makeQuestions({ ask: gate.ask, facts, people, saved: await questions.list() })
  }))
  route('/more', isMoreRequest, async ({ facts, prompts, hunt }) => ({
    prompts: await moreQuestions({ ask: gate.ask, facts, prompts, hunt })
  }))
  route('/steps', isStepsRequest, ({ told }) => splitSteps({ ask: gate.ask, told }))
  route('/probe', isProbeRequest, ({ facts, problem }) => probeProblem({ ask: gate.ask, facts, problem }))
  // The same route words both findings; `preliminary` marks the one of a visit that stopped early.
  route(
    '/finding',
    body => (body.preliminary === true ? isEarlyRequest(body) : isFindingRequest(body)),
    ({ preliminary, kind, problems, hunt, answer }) =>
      preliminary === true
        ? writeEarlyFinding({ ask: gate.ask, kind, answer })
        : writeFinding({ ask: gate.ask, kind, problems, hunt })
  )

  return router
}
