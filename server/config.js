import { randomBytes } from 'node:crypto'
import { hashPasscode } from './utils/passcode.js'

const DEV_PASSCODE = '246810'
const DEFAULT_DAILY_LIMIT = 60
const REQUIRED_IN_PRODUCTION = ['MONGODB_URI', 'SESSION_SECRET', 'PASSCODE_HASH']
const DEV_ORIGINS = Array.from({ length: 10 }, (_, i) => `http://localhost:${4200 + i}`)

export function readConfig(env) {
  const isProduction = env.NODE_ENV === 'production'
  const missing = REQUIRED_IN_PRODUCTION.filter(name => !env[name])
  if (isProduction && missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`)
  }

  const appOrigins = (env.APP_ORIGINS ?? '').split(',').map(origin => origin.trim()).filter(Boolean)

  // Each variable CLAUDE_KEY_<NAME> is one key; <NAME> is what the settings screen shows.
  const claudeKeys = Object.fromEntries(
    Object.entries(env).flatMap(([name, value]) => {
      const key = /^CLAUDE_KEY_(\w+)$/.exec(name)
      return key && value ? [[key[1], value]] : []
    })
  )
  const dailyLimit = Number(env.AI_DAILY_LIMIT || DEFAULT_DAILY_LIMIT)

  return {
    claudeKeys,
    aiDailyLimit: Number.isInteger(dailyLimit) && dailyLimit >= 0 ? dailyLimit : DEFAULT_DAILY_LIMIT,
    port: Number(env.PORT) || 3000,
    mongoUri: env.MONGODB_URI || null,
    sessionSecret: env.SESSION_SECRET || randomBytes(32).toString('hex'),
    passcodeHash: env.PASSCODE_HASH || hashPasscode(DEV_PASSCODE),
    appOrigins: appOrigins.length ? appOrigins : DEV_ORIGINS,
    isProduction
  }
}
