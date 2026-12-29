import drawingIds from '../utils/drawing-ids.json' with { type: 'json' }
import { AiError, DATA_RULE, dataBlock, objectOf } from './claude.js'

const TIME_LIMIT_MS = 60000
const MAX_GAPS = 2
const MAX_SUMMARY = 300
const MAX_QUESTION = 120
const MAX_LABEL = 28

/** The six things to understand about a business, and what an answer should mention. */
export const SUBJECTS = {
  offer: 'what is sold and to whom: main service, kinds of customers, what brings in most of the work',
  arrival: 'how customers arrive: channels, how many a week, busy times',
  journey: 'from first contact to payment: the steps in order, when a price is given, when money arrives',
  people: 'who does what: the people, what only the owner can do',
  records: 'where information is kept: tools, notebooks, files, what is copied between them',
  risk: 'dependence and sensitivity: suppliers and outside parties, customer or health or money details'
}

const string = { type: 'string' }
const subjectId = { type: 'string', enum: Object.keys(SUBJECTS) }

const SCHEMA = objectOf({
  summaries: {
    type: 'array',
    items: objectOf({ id: subjectId, text: string, understood: { type: 'boolean' } })
  },
  gaps: {
    type: 'array',
    items: objectOf({
      factId: subjectId,
      question: string,
      choices: {
        type: 'array',
        items: objectOf({ label: string, drawing: { type: 'string', enum: drawingIds } })
      }
    })
  }
})

const SYSTEM = `You learn what a small business does from what its owner said about six subjects.
The subjects, by id:
${JSON.stringify(SUBJECTS)}

For each answered subject write, in Hebrew:
- summaries: id, text (up to ${MAX_SUMMARY} characters, short and plain, only what the answers say, no number that is
  not in them) and understood: true only when you can point to the answer that tells what the subject asks
- gaps: up to ${MAX_GAPS} questions about a missing detail of a subject that is not understood, the most important
  first. Each question up to ${MAX_QUESTION} characters, ending with "?", with 2 to 5 different answers of up to
  ${MAX_LABEL} characters each and the picture that fits each best ("other" when none fits). Address the owner in the
  plural. Ask nothing about a subject that is marked unknown, and nothing when all is clear.
Never guess, never suggest a solution and do not mention AI.
${DATA_RULE}`

const numbersIn = text => (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map(number => Number(number.replace(/,/g, '')))

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.trim().length <= max

/** The gap as the app shows it, or null when any part of it cannot be shown. */
function checkGap({ factId, question, choices }) {
  if (!isText(question, MAX_QUESTION) || !question.trim().endsWith('?')) return null
  if (!Array.isArray(choices) || choices.length < 2 || choices.length > 5) return null
  if (!choices.every(choice => isText(choice?.label, MAX_LABEL) && drawingIds.includes(choice.drawing))) return null
  if (new Set(choices.map(choice => choice.label.trim())).size !== choices.length) return null

  return {
    factId,
    question: question.trim(),
    choices: choices.map(({ label, drawing }, index) => ({
      id: `a${index + 1}`,
      label: label.trim(),
      drawing,
      isProblem: false
    }))
  }
}

/**
 * A summary of each subject and up to two questions about what is missing. A subject without an answer gets neither,
 * and a summary with a number the owner never gave is replaced by the owner's own words.
 */
export async function knowBusiness({ ask, facts, people }) {
  const data = {
    people,
    facts: facts.map(({ id, answer, unknown }) => ({ id, answer: unknown ? '' : answer, unknown }))
  }
  const answer = await ask({
    system: SYSTEM,
    input: dataBlock(data),
    schema: SCHEMA,
    timeoutMs: TIME_LIMIT_MS,
    effort: 'high'
  })
  if (!Array.isArray(answer?.summaries)) throw new AiError('bad_answer')

  const known = new Set([...(people === null ? [] : [people]), ...data.facts.flatMap(fact => numbersIn(fact.answer))])
  const answered = new Set(data.facts.filter(fact => fact.answer.trim()).map(fact => fact.id))

  const summaries = data.facts.map(({ id, answer: words }) => {
    if (!answered.has(id)) return { id, text: '', understood: false }
    const summary = answer.summaries.find(entry => entry?.id === id)
    const usable = isText(summary?.text, MAX_SUMMARY) && numbersIn(summary.text).every(number => known.has(number))
    return { id, text: usable ? summary.text.trim() : words.trim(), understood: summary?.understood === true }
  })

  const open = new Set(summaries.filter(entry => answered.has(entry.id) && !entry.understood).map(entry => entry.id))
  const gaps = []
  for (const entry of Array.isArray(answer.gaps) ? answer.gaps : []) {
    // One question for a subject, two at most.
    if (gaps.length === MAX_GAPS || !open.has(entry?.factId)) continue
    const gap = checkGap(entry)
    if (!gap) continue
    open.delete(gap.factId)
    gaps.push(gap)
  }

  return { summaries, gaps }
}
