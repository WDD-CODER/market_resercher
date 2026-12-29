import { Router } from 'express'
import { isUuid, validateVisit } from '../utils/validate-visit.js'

function validateWrite(id, { visit, baseRevision, mutationId }) {
  const errors = []
  if (!Number.isInteger(baseRevision) || baseRevision < 0) errors.push('baseRevision')
  if (!isUuid(mutationId)) errors.push('mutationId')
  const visitErrors = validateVisit(visit)
  // The id in the address and the id in the visit name the same record.
  if (!visitErrors.length && visit.id !== id) visitErrors.push('id')
  return [...errors, ...visitErrors]
}

export function createVisitsRouter({ visits, questions }) {
  const router = Router()

  router.get('/', async (_req, res) => {
    res.json(await visits.list())
  })

  router.get('/:id', async (req, res) => {
    const visit = await visits.get(req.params.id)
    if (!visit) return res.status(404).json({ error: 'not_found' })
    res.json(visit)
  })

  router.put('/:id', async (req, res) => {
    const write = req.body ?? {}
    const errors = validateWrite(req.params.id, write)
    if (errors.length) return res.status(400).json({ errors })

    const { status, ...result } = await visits.save(write)
    if (status === 'missing') return res.status(404).json({ error: 'not_found' })
    if (status === 'conflict') return res.status(409).json(result)
    // Counted from the stored visit: a set that was replaced or never used is not part of it.
    const bankIds = write.visit.prompts.flatMap(prompt => (prompt.bankId ? [prompt.bankId] : []))
    await questions.usedBy(write.visit.id, bankIds)
    res.json(result)
  })

  router.delete('/:id', async (req, res) => {
    await visits.remove(req.params.id)
    res.status(204).end()
  })

  return router
}
