import { fileURLToPath } from 'node:url'
import express from 'express'
import helmet from 'helmet'
import { readConfig } from '../config.js'
import { requireAuth } from '../middleware/require-auth.js'
import { createAiRouter } from '../routes/ai.js'
import { createAuthRouter } from '../routes/auth.js'
import { createInterviewRouter } from '../routes/interview.js'
import { createQuestionsRouter } from '../routes/questions.js'
import { createSettingsRouter } from '../routes/settings.js'
import { createVisitsRouter } from '../routes/visits.js'
import { createAiGate } from '../services/ai-gate.js'
import { askClaude as callClaude, searchClaude as callSearch } from '../services/claude.js'
import { createMemoryQuestionStore } from '../services/question-store.js'
import { createMemorySessionStore } from '../services/session-store.js'
import { createMemorySettingsStore } from '../services/settings-store.js'
import { createMemoryVisitStore } from '../services/visit-store.js'

const BUILT_APP = fileURLToPath(new URL('../../dist/market_resercher/browser', import.meta.url))
// The files that say which version of the app is current; a kept copy of them would hide a new one.
const ALWAYS_ASKED_AGAIN = /[\\/](index\.html|ngsw\.json)$/

/** The built app: its files, and the page itself for every other address. */
function serveApp(appDir) {
  const router = express.Router()
  router.use(express.static(appDir, {
    redirect: false,
    setHeaders: (res, path) => {
      if (ALWAYS_ASKED_AGAIN.test(path)) res.set('Cache-Control', 'no-cache')
    }
  }))
  router.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    res.set('Cache-Control', 'no-cache')
    res.sendFile('index.html', { root: appDir, cacheControl: false })
  })
  return router
}

function logRequests(log) {
  return (req, res, next) => {
    const started = Date.now()
    res.on('finish', () => {
      const path = req.originalUrl.split('?')[0]
      log({ event: 'request', method: req.method, path, status: res.statusCode, ms: Date.now() - started })
    })
    next()
  }
}

function allowOrigins(origins) {
  return (req, res, next) => {
    const { origin } = req.headers
    if (!origins.includes(origin)) return next()

    res.set('Access-Control-Allow-Origin', origin)
    res.set('Access-Control-Allow-Credentials', 'true')
    res.vary('Origin')
    if (req.method !== 'OPTIONS') return next()

    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE')
    res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type')
    res.status(204).end()
  }
}

export function createApp({
  config = readConfig({}),
  now = Date.now,
  visits = createMemoryVisitStore({ now }),
  sessions = createMemorySessionStore(),
  settings = createMemorySettingsStore(),
  questions = createMemoryQuestionStore({ now }),
  askClaude = callClaude,
  searchClaude = callSearch,
  log = () => {},
  appDir = config.isProduction ? BUILT_APP : null
} = {}) {
  const app = express()
  app.set('trust proxy', 1)

  app.use(logRequests(log))
  app.use(helmet())
  if (!config.isProduction) app.use(allowOrigins(config.appOrigins))
  app.use(express.json({ limit: '256kb' }))

  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/v1/auth', createAuthRouter({ config, sessions, now }))
  app.use('/api/v1/visits', requireAuth(config), createVisitsRouter({ visits, questions }))
  const gate = createAiGate({ config, settings, askClaude, searchClaude, now })
  app.use('/api/v1/ai', requireAuth(config), createAiRouter({ gate, questions, log }))
  app.use('/api/v1/interview', requireAuth(config), createInterviewRouter({ gate, questions, log }))
  app.use('/api/v1/questions', requireAuth(config), createQuestionsRouter({ questions, gate, log }))
  app.use('/api/v1/settings', requireAuth(config), createSettingsRouter({ gate, settings, config, log }))
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'not_found' })
  })
  if (appDir) app.use(serveApp(appDir))

  // Only the kind of error is logged: its message can quote the request body.
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err)
    const status = err.status >= 400 && err.status < 500 ? err.status : 500
    log({ event: 'request_error', status, error: err.name })
    res.status(status).json({ error: 'server_error' })
  })

  return app
}
