import { jwtVerify } from 'jose'

export function requireAuth(config) {
  const key = new TextEncoder().encode(config.sessionSecret)

  return async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ')
    if (scheme === 'Bearer' && token) {
      try {
        await jwtVerify(token, key, { algorithms: ['HS256'], requiredClaims: ['exp'] })
        return next()
      } catch {
        // an invalid or expired token is answered like a missing one
      }
    }
    res.status(401).json({ error: 'unauthorized' })
  }
}
