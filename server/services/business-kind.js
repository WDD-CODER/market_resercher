import { DATA_RULE, dataBlock, objectOf } from './claude.js'
import { MAX_TITLE } from './make-questions.js'

const TIME_LIMIT_MS = 15000

const SCHEMA = objectOf({ kind: { type: 'string' } })

const SYSTEM = `Name the kind of business described, in Hebrew, in up to four words, such as a trade in the plural.
Never a name of a business or a person, a place or a number.
${DATA_RULE}`

/** A short kind of business from what the owner sells; empty when the AI cannot say. A low-effort call. */
export async function businessKind({ ask, offer, log }) {
  if (!offer.trim()) return ''
  try {
    const reply = await ask({ system: SYSTEM, input: dataBlock({ offer }), schema: SCHEMA, timeoutMs: TIME_LIMIT_MS })
    const kind = typeof reply?.kind === 'string' ? reply.kind.trim() : ''
    // A longer answer would be the description itself, which is never stored.
    return kind.length <= MAX_TITLE ? kind : ''
  } catch (error) {
    log({ event: 'ai', route: '/api/v1/questions', reason: error.reason ?? 'failed' })
    return ''
  }
}
