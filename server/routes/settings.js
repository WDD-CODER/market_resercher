import { Router } from 'express'
import { MODELS, objectOf } from '../services/claude.js'

const TEST = {
  system: 'This checks that the connection works. Answer that it does.',
  input: 'Is the connection working?',
  schema: objectOf({ ok: { type: 'boolean' } }),
  timeoutMs: 15000
}

export function createSettingsRouter({ gate, settings, config, log }) {
  const router = Router()

  router.get('/', async (_req, res) => {
    const { activeKey, model } = await gate.choice()
    res.json({
      keyNames: gate.keyNames,
      activeKey,
      model,
      models: MODELS,
      usedToday: await gate.usedToday(),
      dailyLimit: config.aiDailyLimit
    })
  })

  router.put('/', async (req, res) => {
    const { activeKey, model } = req.body ?? {}
    const knownKey = activeKey === null || gate.keyNames.includes(activeKey)
    if (!knownKey || !MODELS.includes(model)) return res.status(400).json({ error: 'bad_request' })

    await settings.saveChoice({ activeKey, model })
    res.json({ activeKey, model })
  })

  router.post('/test', async (_req, res) => {
    const started = Date.now()
    try {
      await gate.ask(TEST)
      res.json({ ok: true, reason: '' })
    } catch (error) {
      const reason = error.reason ?? 'failed'
      log({ event: 'ai', route: '/api/v1/settings/test', ms: Date.now() - started, reason })
      res.json({ ok: false, reason })
    }
  })

  return router
}
