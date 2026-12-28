import { randomBytes } from 'node:crypto'
import { hashPasscode } from './utils/passcode.js'

const DEV_PASSCODE = '246810'
const REQUIRED_IN_PRODUCTION = ['MONGODB_URI', 'SESSION_SECRET', 'PASSCODE_HASH']
const DEV_ORIGINS = Array.from({ length: 10 }, (_, i) => `http://localhost:${4200 + i}`)

export function readConfig(env) {
  const isProduction = env.NODE_ENV === 'production'
  const missing = REQUIRED_IN_PRODUCTION.filter(name => !env[name])
  if (isProduction && missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`)
  }

  const appOrigins = (env.APP_ORIGINS ?? '').split(',').map(origin => origin.trim()).filter(Boolean)

  return {
    port: Number(env.PORT) || 3000,
    mongoUri: env.MONGODB_URI || null,
    sessionSecret: env.SESSION_SECRET || randomBytes(32).toString('hex'),
    passcodeHash: env.PASSCODE_HASH || hashPasscode(DEV_PASSCODE),
    appOrigins: appOrigins.length ? appOrigins : DEV_ORIGINS,
    isProduction
  }
}
