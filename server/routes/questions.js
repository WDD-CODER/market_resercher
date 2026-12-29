import { Router } from 'express'
import { businessKind } from '../services/business-kind.js'
import { checkQuestion, MAX_TITLE } from '../services/make-questions.js'

/* A whole card of the first subject. */
const MAX_OFFER = 2500

/** The fields of a saved question as they may be set, or null when it cannot be shown. */
function readQuestion(value) {
  const checked = checkQuestion(value)
  if (!checked) return null
  const { question, title, choices, topic, purpose } = checked
  return { question, title, choices, topic, purpose }
}

const isKind = value => typeof value === 'string' && value.length <= MAX_TITLE

export function createQuestionsRouter({ questions, gate, log }) {
  const router = Router()

  router.get('/', async (_req, res) => {
    res.json(await questions.list())
  })

  router.post('/', async (req, res) => {
    const { prompt, offer } = req.body ?? {}
    const entry = readQuestion(prompt)
    if (!entry || typeof offer !== 'string' || offer.length > MAX_OFFER) {
      return res.status(400).json({ error: 'bad_request' })
    }

    const stored = await questions.findByQuestion(entry.question)
    if (stored) return res.json(stored)
    // What was sold is only read: the kind of business is all that is kept of it.
    const kind = await businessKind({ ask: gate.ask, offer, log })
    const { doc } = await questions.add({ ...entry, businessKind: kind })
    res.json(doc)
  })

  router.put('/:id', async (req, res) => {
    const body = req.body ?? {}
    const entry = readQuestion(body)
    if (!entry || !isKind(body.businessKind)) return res.status(400).json({ error: 'bad_request' })

    const change = { ...entry, businessKind: body.businessKind.trim() }
    const { status, doc } = await questions.update(req.params.id, change)
    if (status === 'missing') return res.status(404).json({ error: 'not_found' })
    if (status === 'duplicate') return res.status(409).json({ error: 'duplicate' })
    res.json(doc)
  })

  router.delete('/:id', async (req, res) => {
    await questions.remove(req.params.id)
    res.status(204).end()
  })

  return router
}
