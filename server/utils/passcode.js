import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const KEY_LENGTH = 64

export function hashPasscode(text) {
  const salt = randomBytes(16)
  return `scrypt:${salt.toString('hex')}:${scryptSync(text, salt, KEY_LENGTH).toString('hex')}`
}

export function verifyPasscode(text, hash) {
  const [scheme, salt, key] = String(hash).split(':')
  if (typeof text !== 'string' || scheme !== 'scrypt' || !salt || !key) return false
  const expected = Buffer.from(key, 'hex')
  if (expected.length !== KEY_LENGTH) return false
  return timingSafeEqual(scryptSync(text, Buffer.from(salt, 'hex'), KEY_LENGTH), expected)
}
