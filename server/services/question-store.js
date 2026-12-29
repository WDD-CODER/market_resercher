import { randomUUID } from 'node:crypto'
import { ENTITY_TYPES } from '../utils/entity-types.js'

/*
 * The questions Dan saved. Nothing about a customer is kept: only the question, its answers and what Dan
 * can edit. The rules are written once, over a few operations that memory and Mongo each provide.
 */

/* Which visits a question was used in only serves the count; it stays in the store. */
function shown(doc) {
  if (!doc) return doc
  const { usedIn: _usedIn, ...question } = doc
  return question
}

function createQuestionStore(records, now) {
  const time = () => new Date(now()).toISOString()

  return {
    list: async () => (await records.all()).map(shown),
    get: async id => shown(await records.find(id)),
    findByQuestion: async question => shown(await records.findByQuestion(question)),

    /** The same question text is stored once: then the stored one is returned. */
    async add(entry) {
      const stored = await records.findByQuestion(entry.question)
      if (stored) return { doc: shown(stored), created: false }
      const at = time()
      const doc = { _id: randomUUID(), ...entry, timesUsed: 0, createdAt: at, updatedAt: at }
      await records.insert(doc)
      return { doc, created: true }
    },

    async update(id, change) {
      const same = await records.findByQuestion(change.question)
      if (same && same._id !== id) return { status: 'duplicate' }
      const doc = await records.change(id, { ...change, updatedAt: time() })
      return doc ? { status: 'saved', doc: shown(doc) } : { status: 'missing' }
    },

    remove: id => records.delete(id),
    /** The saved questions a visit holds now. Each visit counts once, however often it is saved. */
    usedBy: (visitId, ids) => records.count(visitId, ids)
  }
}

export function createMemoryQuestionStore({ now = Date.now } = {}) {
  const saved = new Map()

  return createQuestionStore({
    async all() {
      return structuredClone([...saved.values()].reverse())
    },
    async find(id) {
      return structuredClone(saved.get(id) ?? null)
    },
    async findByQuestion(question) {
      return structuredClone([...saved.values()].find(doc => doc.question === question) ?? null)
    },
    async insert(doc) {
      saved.set(doc._id, structuredClone(doc))
    },
    async change(id, change) {
      if (!saved.has(id)) return null
      saved.set(id, { ...saved.get(id), ...structuredClone(change) })
      return structuredClone(saved.get(id))
    },
    async delete(id) {
      saved.delete(id)
    },
    async count(visitId, ids) {
      for (const doc of saved.values()) {
        const usedIn = new Set(doc.usedIn)
        const counted = usedIn.has(visitId)
        if (counted === ids.includes(doc._id)) continue
        if (counted) usedIn.delete(visitId)
        else usedIn.add(visitId)
        doc.usedIn = [...usedIn]
        doc.timesUsed += counted ? -1 : 1
      }
    }
  }, now)
}

export function createMongoQuestionStore(db, { now = Date.now } = {}) {
  const saved = db.collection(ENTITY_TYPES.QUESTION)

  return createQuestionStore({
    all: () => saved.find({}).sort({ createdAt: -1 }).toArray(),
    find: id => saved.findOne({ _id: id }),
    findByQuestion: question => saved.findOne({ question }),
    insert: doc => saved.insertOne(doc),
    change: (id, change) => saved.findOneAndUpdate({ _id: id }, { $set: change }, { returnDocument: 'after' }),
    delete: id => saved.deleteOne({ _id: id }),
    async count(visitId, ids) {
      await saved.updateMany(
        { _id: { $in: ids }, usedIn: { $ne: visitId } },
        { $addToSet: { usedIn: visitId }, $inc: { timesUsed: 1 } }
      )
      await saved.updateMany(
        { _id: { $nin: ids }, usedIn: visitId },
        { $pull: { usedIn: visitId }, $inc: { timesUsed: -1 } }
      )
    }
  }, now)
}
