import { ENTITY_TYPES } from '../utils/entity-types.js'

/* The chosen key name and model, and how many AI calls each day used. Keys themselves are never stored. */

const CHOICE = 'ai'

export function createMemorySettingsStore() {
  const used = new Map()
  let chosen = null

  return {
    async choice() {
      return chosen
    },
    async saveChoice({ activeKey, model }) {
      chosen = { activeKey, model }
    },
    async usedOn(day) {
      return used.get(day) ?? 0
    },
    /** Counts one call; false when the day has none left. */
    async take(day, limit) {
      const count = used.get(day) ?? 0
      if (count >= limit) return false
      used.set(day, count + 1)
      return true
    }
  }
}

export function createMongoSettingsStore(db) {
  const settings = db.collection(ENTITY_TYPES.SETTINGS)
  const usage = db.collection(ENTITY_TYPES.AI_USAGE)

  async function take(day, limit, retry = true) {
    if (limit < 1) return false
    try {
      await usage.updateOne({ _id: day, count: { $lt: limit } }, { $inc: { count: 1 } }, { upsert: true })
      return true
    } catch (error) {
      // The day exists and the filter did not match: it is full, or another call made it just now.
      if (error.code !== 11000) throw error
      return retry ? take(day, limit, false) : false
    }
  }

  return {
    async choice() {
      const stored = await settings.findOne({ _id: CHOICE })
      return stored && { activeKey: stored.activeKey, model: stored.model }
    },
    async saveChoice({ activeKey, model }) {
      await settings.updateOne({ _id: CHOICE }, { $set: { activeKey, model } }, { upsert: true })
    },
    async usedOn(day) {
      return (await usage.findOne({ _id: day }))?.count ?? 0
    },
    take
  }
}
