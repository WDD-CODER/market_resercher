import drawingIds from '../utils/drawing-ids.json' with { type: 'json' }
import general from '../utils/hunt-prompts.json' with { type: 'json' }
import { AiError, DATA_RULE, dataBlock, objectOf } from './claude.js'

const TIME_LIMIT_MS = 45000
const MAX_QUESTION = 120
const MAX_LABEL = 28
const MAX_TITLE = 40

const string = { type: 'string' }

const SCHEMA = objectOf({
  subjects: {
    type: 'array',
    items: objectOf({
      id: { type: 'string', enum: general.map(prompt => prompt.id) },
      title: string,
      question: string,
      choices: {
        type: 'array',
        items: objectOf({
          label: string,
          drawing: { type: 'string', enum: drawingIds },
          isProblem: { type: 'boolean' }
        })
      }
    })
  }
})

const SYSTEM = `You adapt the ten questions of a short interview with a business owner to their kind of business.
Each subject below has a fixed meaning. Keep every id. For each one write, in Hebrew:
- title: a short name of the problem, up to ${MAX_TITLE} characters
- question: one question up to ${MAX_QUESTION} characters that ends with "?"
- choices: 3 to 5 different answers, each up to ${MAX_LABEL} characters, with the picture that fits its meaning best
  (use "other" when none fits) and isProblem true when the answer shows a problem
Rules: ask about the last real event, not about a typical week. Use the words of this trade. Address the owner in the
plural. Do not suggest a solution and do not mention AI. Every question has at least one answer that is a problem.
${DATA_RULE}

The general version of the ten subjects:
${JSON.stringify(general)}`

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.trim().length <= max

/** The adapted subject, or null when any part of it cannot be shown. */
function check(subject) {
  const { id, title, question, choices } = subject
  if (!isText(title, MAX_TITLE) || !isText(question, MAX_QUESTION) || !question.trim().endsWith('?')) return null
  if (!Array.isArray(choices) || choices.length < 3 || choices.length > 5) return null

  const good = choices.every(
    choice =>
      isText(choice?.label, MAX_LABEL) && drawingIds.includes(choice.drawing) && typeof choice.isProblem === 'boolean'
  )
  if (!good || !choices.some(choice => choice.isProblem)) return null
  if (new Set(choices.map(choice => choice.label.trim())).size !== choices.length) return null

  return {
    id,
    title: title.trim(),
    question: question.trim(),
    choices: choices.map(({ label, drawing, isProblem }, index) => ({
      id: `a${index + 1}`,
      label: label.trim(),
      drawing,
      isProblem
    }))
  }
}

/** The ten questions in their fixed order; a subject that came back wrong keeps its general version. */
export async function adaptPrompts({ ask, kind, people, tools }) {
  const answer = await ask({
    system: SYSTEM,
    input: dataBlock({ kind, people, tools }),
    schema: SCHEMA,
    timeoutMs: TIME_LIMIT_MS
  })
  const subjects = Array.isArray(answer?.subjects) ? answer.subjects : []
  const adapted = general.map(prompt => {
    const subject = subjects.find(entry => entry?.id === prompt.id)
    return subject ? check(subject) : null
  })
  if (adapted.every(prompt => !prompt)) throw new AiError('bad_answer')
  return adapted.map((prompt, index) => prompt ?? general[index])
}
