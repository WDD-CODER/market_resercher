import { ENTITY_TYPES } from '../utils/entity-types.js'

/* The saving rules are written once, over a few operations that memory and Mongo each provide. */

function toVisit({ _id, lastMutationId, ...visit }) {
  return visit
}

function toSummary(record) {
  return {
    id: record.id,
    businessName: record.business.name,
    // In a conversation the AI names the kind, and it is kept there.
    businessKind: record.business.kind || record.interview?.kind || '',
    stage: record.cursor.stage,
    updatedAt: record.updatedAt
  }
}

function createVisitStore(records, now) {
  return {
    async list() {
      return (await records.newestFirst()).map(toSummary)
    },

    async get(id) {
      const record = await records.find(id)
      return record ? toVisit(record) : null
    },

    async save({ visit, baseRevision, mutationId }) {
      const revision = baseRevision + 1
      const updatedAt = new Date(now()).toISOString()
      const record = { ...visit, _id: visit.id, revision, updatedAt, lastMutationId: mutationId }

      const written = baseRevision === 0
        ? await records.insert(record)
        : await records.replace(record, baseRevision)
      if (written) return { status: 'saved', revision, updatedAt }

      const stored = await records.find(visit.id)
      if (!stored) return { status: 'missing' }
      // The earlier attempt was saved and only its reply was lost.
      if (stored.lastMutationId === mutationId) {
        return { status: 'saved', revision: stored.revision, updatedAt: stored.updatedAt }
      }
      return { status: 'conflict', current: toVisit(stored) }
    },

    async remove(id) {
      await records.delete(id)
    }
  }
}

export function createMemoryVisitStore({ now = Date.now } = {}) {
  const visits = new Map()

  return createVisitStore({
    async newestFirst() {
      return [...visits.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },
    async find(id) {
      return structuredClone(visits.get(id))
    },
    async insert(record) {
      if (visits.has(record._id)) return false
      visits.set(record._id, structuredClone(record))
      return true
    },
    async replace(record, baseRevision) {
      if (visits.get(record._id)?.revision !== baseRevision) return false
      visits.set(record._id, structuredClone(record))
      return true
    },
    async delete(id) {
      visits.delete(id)
    }
  }, now)
}

export function createMongoVisitStore(db, { now = Date.now } = {}) {
  const visits = db.collection(ENTITY_TYPES.VISIT)

  return createVisitStore({
    async newestFirst() {
      const projection = {
        id: 1, 'business.name': 1, 'business.kind': 1, 'interview.kind': 1, 'cursor.stage': 1, updatedAt: 1
      }
      return visits.find({}, { projection }).sort({ updatedAt: -1 }).toArray()
    },
    async find(id) {
      return visits.findOne({ _id: id })
    },
    async insert(record) {
      try {
        await visits.insertOne(record)
        return true
      } catch (error) {
        if (error.code === 11000) return false
        throw error
      }
    },
    async replace(record, baseRevision) {
      const result = await visits.replaceOne({ _id: record._id, revision: baseRevision }, record)
      return result.matchedCount === 1
    },
    async delete(id) {
      await visits.deleteOne({ _id: id })
    }
  }, now)
}
