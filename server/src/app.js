import express from 'express'
import helmet from 'helmet'
import { readConfig } from '../config.js'
import { requireAuth } from '../middleware/require-auth.js'
import { createAuthRouter } from '../routes/auth.js'
import { createVisitsRouter } from '../routes/visits.js'
import { createMemorySessionStore } from '../services/session-store.js'
import { createMemoryVisitStore } from '../services/visit-store.js'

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
  log = () => {}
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
  app.use('/api/v1/visits', requireAuth(config), createVisitsRouter({ visits }))

  // Only the kind of error is logged: its message can quote the request body.
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err)
    const status = err.status >= 400 && err.status < 500 ? err.status : 500
    log({ event: 'request_error', status, error: err.name })
    res.status(status).json({ error: 'server_error' })
  })

  return app
}
