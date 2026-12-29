import drawingIds from '../utils/drawing-ids.json' with { type: 'json' }
import { AiError, DATA_RULE, dataBlock, objectOf } from './claude.js'

const TIME_LIMIT_MS = 45000
const COUNT = 2
const MAX_QUESTION = 120
const MAX_LABEL = 28

const string = { type: 'string' }

const SCHEMA = objectOf({
  probes: {
    type: 'array',
    items: objectOf({
      question: string,
      choices: {
        type: 'array',
        items: objectOf({ label: string, drawing: { type: 'string', enum: drawingIds } })
      }
    })
  }
})

const SYSTEM = `You check one problem of a small business in depth: what the business is, what the owner told about the
last case and its steps. Write exactly ${COUNT} questions in Hebrew, in plural address, about this case: where the
information comes from, what is decided and how, or what happens when it goes wrong. Ask nothing that was already said.
Each question up to ${MAX_QUESTION} characters, ending with "?", with 2 to 5 different answers of up to ${MAX_LABEL}
characters each and the picture that fits each best ("other" when none fits). Say "problem" and "solution"; do not
mention AI.
${DATA_RULE}`

const STEP_FIELDS = ['text', 'who', 'tool', 'kind', 'activeMinutes', 'waitMinutes']

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.trim().length <= max

/** The question as the app shows it, or null when any part of it cannot be shown. */
function checkProbe(entry) {
  const { question, choices } = entry ?? {}
  if (!isText(question, MAX_QUESTION) || !question.trim().endsWith('?')) return null
  if (!Array.isArray(choices) || choices.length < 2 || choices.length > 5) return null
  if (!choices.every(choice => isText(choice?.label, MAX_LABEL) && drawingIds.includes(choice.drawing))) return null
  if (new Set(choices.map(choice => choice.label.trim())).size !== choices.length) return null

  return {
    question: question.trim(),
    choices: choices.map(({ label, drawing }, index) => ({
      id: `a${index + 1}`,
      label: label.trim(),
      drawing,
      isProblem: false
    })),
    choice: '',
    note: ''
  }
}

/** Exactly two questions about one problem. */
export async function probeProblem({ ask, facts, problem }) {
  const { title, told, steps } = problem
  const data = {
    facts: facts.map(({ id, answer, unknown }) => ({ id, answer: unknown ? '' : answer, unknown })),
    problem: {
      title,
      told,
      steps: steps.map(step => Object.fromEntries(STEP_FIELDS.map(field => [field, step[field]])))
    }
  }
  const answer = await ask({
    system: SYSTEM,
    input: dataBlock(data),
    schema: SCHEMA,
    timeoutMs: TIME_LIMIT_MS,
    effort: 'high'
  })

  const probes = (Array.isArray(answer?.probes) ? answer.probes : []).map(checkProbe).filter(Boolean)
  if (probes.length < COUNT) throw new AiError('bad_answer')
  return { probes: probes.slice(0, COUNT) }
}
