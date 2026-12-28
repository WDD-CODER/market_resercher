import { ENTITY_TYPES } from '../utils/entity-types.js'

/* Sessions are kept by the hash of their refresh token; the token itself is never stored. */

export function createMemorySessionStore() {
  const sessions = new Map()

  return {
    async create(tokenHash, expiresAt) {
      sessions.set(tokenHash, expiresAt)
    },
    async extend(tokenHash, now, expiresAt) {
      const current = sessions.get(tokenHash)
      if (current === undefined || current <= now) {
        sessions.delete(tokenHash)
        return false
      }
      sessions.set(tokenHash, expiresAt)
      return true
    },
    async remove(tokenHash) {
      sessions.delete(tokenHash)
    }
  }
}

export function createMongoSessionStore(db) {
  const sessions = db.collection(ENTITY_TYPES.AUTH_SESSION)

  return {
    async create(tokenHash, expiresAt) {
      await sessions.insertOne({ _id: tokenHash, expiresAt: new Date(expiresAt) })
    },
    async extend(tokenHash, now, expiresAt) {
      const result = await sessions.updateOne(
        { _id: tokenHash, expiresAt: { $gt: new Date(now) } },
        { $set: { expiresAt: new Date(expiresAt) } }
      )
      return result.matchedCount === 1
    },
    async remove(tokenHash) {
      await sessions.deleteOne({ _id: tokenHash })
    }
  }
}
