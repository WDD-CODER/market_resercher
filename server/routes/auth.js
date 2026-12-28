import { createHash, randomBytes } from 'node:crypto'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { SignJWT } from 'jose'
import { verifyPasscode } from '../utils/passcode.js'

const COOKIE = 'refreshToken'
const COOKIE_PATH = '/api/v1/auth'
const SESSION_MS = 30 * 24 * 60 * 60 * 1000
const LOCK_MS = 15 * 60 * 1000
const MAX_WRONG = 5

const hashToken = token => createHash('sha256').update(token).digest('hex')

function readRefreshToken(req) {
  const prefix = `${COOKIE}=`
  const pair = (req.headers.cookie ?? '').split(';').map(part => part.trim()).find(part => part.startsWith(prefix))
  return pair ? pair.slice(prefix.length) : null
}

export function createAuthRouter({ config, sessions, now }) {
  const router = Router()
  const key = new TextEncoder().encode(config.sessionSecret)
  const cookieOptions = { httpOnly: true, sameSite: 'strict', path: COOKIE_PATH, secure: config.isProduction }
  let wrongInARow = 0
  let lockedUntil = 0

  const signAccessToken = () => new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(key)

  const sendTokens = async (res, refreshToken) => {
    res.cookie(COOKIE, refreshToken, { ...cookieOptions, maxAge: SESSION_MS })
    res.json({ accessToken: await signAccessToken() })
  }

  const perAddress = rateLimit({
    windowMs: LOCK_MS,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'locked' }
  })

  router.post('/login', perAddress, async (req, res) => {
    if (now() < lockedUntil) return res.status(429).json({ error: 'locked' })

    if (!verifyPasscode(req.body?.passcode, config.passcodeHash)) {
      wrongInARow += 1
      if (wrongInARow >= MAX_WRONG) {
        lockedUntil = now() + LOCK_MS
        wrongInARow = 0
      }
      return res.status(401).json({ error: 'wrong_passcode' })
    }

    wrongInARow = 0
    const refreshToken = randomBytes(32).toString('base64url')
    await sessions.create(hashToken(refreshToken), now() + SESSION_MS)
    await sendTokens(res, refreshToken)
  })

  // The refresh token is not rotated: a lost reply must not sign the tablet out.
  router.post('/refresh', async (req, res) => {
    const refreshToken = readRefreshToken(req)
    const known = refreshToken && await sessions.extend(hashToken(refreshToken), now(), now() + SESSION_MS)
    if (!known) return res.status(401).json({ error: 'unauthorized' })
    await sendTokens(res, refreshToken)
  })

  router.post('/logout', async (req, res) => {
    const refreshToken = readRefreshToken(req)
    if (refreshToken) await sessions.remove(hashToken(refreshToken))
    res.clearCookie(COOKIE, cookieOptions)
    res.status(204).end()
  })

  return router
}
