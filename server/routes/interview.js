import { Router } from 'express'
import { ROUND_SIZE, draftResult, editResult, nextRound, researchTrade, startInterview } from '../services/interview/interview.js'

const MAX_TEXT = 4000
const MAX_BRIEF = 8000
/* The map questions, twelve questions and the checks between them. */
const MAX_SAID = 24
const MOST_SAVED = 20

const isText = (value, max = MAX_TEXT) => typeof value === 'string' && value.length <= max
const isFull = (value, max) => isText(value, max) && value.trim() !== ''
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const listOf = (value, max, test) => Array.isArray(value) && value.length <= max && value.every(test)

const isVisit = visit =>
  isObject(visit) &&
  isFull(visit.telling) &&
  isText(visit.area, 200) &&
  isText(visit.kind, 200) &&
  isText(visit.brief, MAX_BRIEF) &&
  listOf(visit.said, MAX_SAID, entry => isObject(entry) && isFull(entry.question) && isText(entry.answer) && isText(entry.lens, 20)) &&
  listOf(visit.clues, 12, isObject) &&
  listOf(visit.theories, 6, isObject) &&
  listOf(visit.insights, 6, entry => isText(entry, 300)) &&
  JSON.stringify([visit.clues, visit.theories]).length <= 30000

export function createInterviewRouter({ gate, questions, log }) {
  const router = Router()

  // Only the route, the time and the reason are logged, never what was sent or answered.
  const route = (path, isValid, run) => {
    router.post(path, async (req, res) => {
      const body = req.body ?? {}
      // Nothing the owner said goes to the AI without a yes.
      if (body.consent !== true || !isValid(body)) return res.status(400).json({ error: 'bad_request' })

      const started = Date.now()
      const done = reason => log({ event: 'ai', route: `/api/v1/interview${path}`, ms: Date.now() - started, reason })
      try {
        res.json(await run(body))
        done('ok')
      } catch (error) {
        const reason = error.reason ?? 'failed'
        done(reason)
        res.status(503).json({ reason })
      }
    })
  }

  route(
    '/start',
    ({ telling, area }) => isFull(telling) && isText(area, 200),
    ({ telling, area }) => startInterview({ ask: gate.ask, telling, area })
  )
  route(
    '/research',
    ({ kind, area, searchTopics }) =>
      isFull(kind, 200) && isText(area, 200) && listOf(searchTopics, 4, topic => isFull(topic, 200)),
    ({ kind, area, searchTopics }) => researchTrade({ search: gate.search, kind, area, searchTopics })
  )
  route(
    '/round',
    ({ visit, round }) => isVisit(visit) && Object.hasOwn(ROUND_SIZE, round),
    async ({ visit, round }) => {
      const words = visit.kind.split(/\s+/).filter(word => word.length > 2)
      const saved = (await questions.list())
        .filter(({ businessKind }) => words.some(word => businessKind.includes(word)))
        .slice(0, MOST_SAVED)
        .map(({ question, purpose, businessKind }) => ({ question, purpose, businessKind }))
      return nextRound({ ask: gate.ask, visit: { ...visit, saved }, round: Number(round) })
    }
  )
  route('/draft', ({ visit }) => isVisit(visit), ({ visit }) => draftResult({ ask: gate.ask, visit }))
  route(
    '/result',
    ({ visit, draft }) =>
      isVisit(visit) &&
      isObject(draft) &&
      listOf(draft.leaks, 8, isObject) &&
      draft.leaks.length > 0 &&
      isObject(draft.readyNow) &&
      JSON.stringify(draft).length <= 30000,
    ({ visit, draft }) => editResult({ ask: gate.ask, visit, draft })
  )

  return router
}
