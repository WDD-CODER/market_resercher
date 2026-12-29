import { DATA_RULE, dataBlock, objectOf } from './claude.js'
import { checkQuestion, QUESTION_FIELDS, QUESTION_RULES } from './make-questions.js'

const TIME_LIMIT_MS = 45000
const MOST = 2
const MOST_IN_A_VISIT = 12

const SCHEMA = objectOf({ questions: { type: 'array', items: objectOf(QUESTION_FIELDS) } })

const SYSTEM = `You read the answers of a short interview with a small business owner.
Only when something that matters for finding wasted time is still unclear, ask about it: at most ${MOST} more
questions. When all is clear enough, return none.
${QUESTION_RULES}
${DATA_RULE}`

/** Up to two more questions about what is still unclear; none once the visit holds twelve. */
export async function moreQuestions({ ask, facts, prompts, hunt }) {
  const room = Math.min(MOST, MOST_IN_A_VISIT - prompts.length)
  if (room <= 0) return []

  const answers = prompts.map(prompt => {
    const answer = hunt.find(entry => entry.promptId === prompt.id)
    return {
      question: prompt.question,
      answer: prompt.choices.find(choice => choice.id === answer?.choice)?.label ?? '',
      isProblem: answer?.isProblem ?? null,
      note: answer?.note ?? '',
      timesLastMonth: answer?.timesLastMonth ?? null,
      bother: answer?.bother ?? null
    }
  })
  const reply = await ask({
    system: SYSTEM,
    input: dataBlock({
      facts: facts.map(({ id, answer, unknown }) => ({ id, answer: unknown ? '' : answer, unknown })),
      answers
    }),
    schema: SCHEMA,
    timeoutMs: TIME_LIMIT_MS,
    effort: 'high'
  })

  const asked = new Set(prompts.map(prompt => prompt.question))
  const taken = new Set(prompts.map(prompt => prompt.id))
  const more = []
  let number = prompts.length
  for (const entry of Array.isArray(reply?.questions) ? reply.questions : []) {
    const question = checkQuestion(entry)
    if (more.length === room || !question || asked.has(question.question)) continue
    asked.add(question.question)
    do number += 1
    while (taken.has(`q${number}`))
    more.push({ id: `q${number}`, ...question, bankId: null })
  }
  return more
}
