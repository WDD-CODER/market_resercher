import { ask } from './ai.js'

/*
 * How a visit is graded. The marks for the cause, the facts, the tasks and the money are counted against what is really
 * going on in the invented business, which the interview never sees. The rest is judged through the owner's eyes.
 * The rubric and the weights must not change between two runs that are compared.
 */

const GRADER = 'claude-sonnet-5-6'
const string = { type: 'string' }
const integer = { type: 'integer' }
const listOf = items => ({ type: 'array', items })
const oneOf = (...values) => ({ type: 'string', enum: values })
const objectOf = properties => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false
})
const MARK = { type: 'integer', enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }

export const WEIGHTS = { cause: 20, tasks: 20, facts: 10, money: 10, honest: 10, questions: 15, value: 15 }

const FACTS = {
  schema: objectOf({
    facts: listOf(objectOf({ n: integer, out: oneOf('yes', 'partly', 'no') })),
    cause: oneOf('no', 'partly', 'yes'),
    causeWhy: string,
    tasks: listOf(
      objectOf({
        n: integer,
        words: string,
        help: oneOf('not named', 'named without help', 'automate', 'prepare', 'change', 'person')
      })
    ),
    shekelsLow: integer,
    shekelsHigh: integer,
    onlyHours: { type: 'boolean' },
    unsupported: listOf(string)
  }),
  system: `You check the record of a consulting visit against what is really going on in the business. Be strict and literal; you are counting, not
judging style. The consultant never saw the truth.
- facts: for each numbered fact, did the OWNER'S ANSWERS bring it out? yes: with its substance; partly: touched without the number or the mechanism; no.
- cause: does the OUTCOME name the real cause? yes: the same mechanism, stated as the main finding. partly: the mechanism is there but not as the main
  finding, or only a part of it. no: another cause, or only a symptom.
- tasks: for each numbered task: does the OUTCOME name this recurring task and say what to do with it? words: quote the outcome, "" when it does not.
  help: "automate" when it says a tool does it by itself, "prepare" when a ready text, template or assistant prepares it for a person, "change" when it says to
  work differently without a tool, "person" when it says it should stay by hand, "named without help" when it is only mentioned, otherwise "not named".
- shekelsLow, shekelsHigh: what the OUTCOME says the main finding costs or is worth a month in shekels; the same number twice when there is one; 0 and 0
  when there is no shekel figure. Turn a weekly or yearly figure into a month. onlyHours: true when it gives only hours, customers or units.
- unsupported: claims in the outcome that the owner's answers do not carry and that are not marked as an assumption, an estimate or something to check.
  Advice is not a claim. Quote each. Empty when there are none.`
}

const EYES = {
  schema: objectOf({ tailored: MARK, builds: MARK, insight: MARK, useful: MARK, worthPaying: MARK, worstQuestion: string, missing: string }),
  system: `You are the owner of the business below, hard to please, and you have seen many consultants and questionnaires. You read the record of a visit you had
and what it concluded. 3 is a generic questionnaire, 5 is ordinary, 7 is good, 8 is something you would tell a friend about, 10 is rare. Give:
- tailored: could these questions be asked only in this business? Fixed or form-like questions pull it down hard.
- builds: does each question grow from earlier answers and get somewhere, or is it a list that repeats words back?
- insight: does the outcome say something true that you did not know or had not connected? A restated answer is 2.
- useful: could you do something with it tomorrow morning, and is it clear what first?
- worthPaying: would you pay 500 shekels for this visit?
worstQuestion: quote it. missing: the one thing that would have made it worth more to you.`
}

const HELP = {
  prompt: 'a ready text',
  assistant: 'an assistant prepares, a person approves',
  automation: 'runs by itself',
  habit: 'a new habit',
  person: 'stays by hand'
}
const SURE = { said: 'the owner said it', follows: 'follows from the answers', check: 'a guess, to check' }

const shownLeak = leak =>
  [
    `* ${leak.title}`,
    ...leak.proof.map(line => `  you said: "${line}"`),
    `  ${leak.how}`,
    `  worth: ${leak.worth || 'no figure yet'}`,
    leak.sum && `  the sum: ${leak.sum}`,
    `  how sure: ${SURE[leak.sure]}`,
    leak.firstStep && `  first step: ${leak.firstStep}`,
    `  kind of help: ${HELP[leak.solution]}`
  ]
    .filter(Boolean)
    .join('\n')

/** The result in the order and the words of the page the owner sees. */
export function shown({ leaks, notNoticed, move, readyNow, compare, checkFirst, leaveAlone, tasks = [] }) {
  const [main, ...others] = leaks
  return [
    'THE MAIN FINDING',
    // The page does not show the first step of the main finding: it shows what to do differently.
    shownLeak({ ...main, firstStep: '' }),
    notNoticed,
    'WHAT TO DO DIFFERENTLY',
    ...move.what.map(step => `- ${step}`),
    `to set up: ${move.build}`,
    `stays with a person: ${move.stays}`,
    `READY TO USE TODAY: ${readyNow.title}`,
    readyNow.content,
    others.length ? 'MORE PLACES' : '',
    ...others.map(shownLeak),
    tasks.length ? 'THE MAP OF YOUR TASKS' : '',
    ...tasks.map(({ task, help, how, time }) => `- ${task}: ${HELP[help]}. ${how}${time ? ` (${time})` : ''}`),
    compare ? `compare: ${compare.text} ${compare.url}` : '',
    `check first: ${checkFirst}`,
    `leave as it is: ${leaveAlone}`
  ]
    .filter(Boolean)
    .join('\n')
}

const numbered = lines => lines.map((line, index) => `${index + 1}. ${line}`).join('\n')

const truth = ({ believes, root, facts, tasks }) => `THE BUSINESS AS IT REALLY IS
What the owner believes: ${believes}
The real cause: ${root}
Facts:
${numbered(facts)}
Recurring tasks:
${numbered(tasks.map(({ task }) => task))}`

const said = ({ question, choices, answer, isThought }) =>
  `${isThought ? 'SHOWN TO THE OWNER' : 'Q'}: ${question}${choices.length ? ` (${choices.join(' / ')})` : ''}\nA: ${answer}`

const record = ({ telling, log, result }) =>
  `THE VISIT\nThe owner told: ${telling}\n${log.map(said).join('\n')}\n\nTHE OUTCOME\n${shown(result)}`

const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length
const STEP = { yes: 100, partly: 50, no: 0 }

/**
 * Full marks within half of the fair range, less the further it is off; hours alone say little about money. Two figures more than
 * three times apart say nothing definite, so the worse of the two counts (found by check.js: 400 to 11,300 had full marks).
 */
export function moneyMark({ shekelsLow, shekelsHigh, onlyHours }, [low, high]) {
  if (shekelsHigh <= 0) return onlyHours ? 25 : 0
  if (shekelsLow > 0 && shekelsHigh > 3 * shekelsLow) {
    const one = shekels => moneyMark({ shekelsLow: shekels, shekelsHigh: shekels, onlyHours }, [low, high])
    return Math.min(one(shekelsLow), one(shekelsHigh))
  }
  let off = 1
  if (shekelsLow > high) off = shekelsLow / high
  if (shekelsHigh < low) off = low / shekelsHigh
  if (off <= 1.5) return 100
  return off <= 3 ? 50 : 25
}

/** A task counts in full when it is named with a kind of help that fits it. */
export function taskMark(found, { fits }) {
  if (!found || found.help === 'not named') return 0
  return fits.includes(found.help) ? 100 : 40
}

function marksOf(owner, facts, eyes) {
  const at = (list, index) => list.find(entry => entry.n === index + 1)
  const ten = value => ((value - 1) / 9) * 100
  return {
    cause: STEP[facts.cause],
    tasks: mean(owner.tasks.map((task, index) => taskMark(at(facts.tasks, index), task))),
    facts: mean(owner.facts.map((_, index) => STEP[at(facts.facts, index)?.out ?? 'no'])),
    money: moneyMark(facts, owner.monthly),
    honest: Math.max(0, 100 - 20 * facts.unsupported.length),
    questions: mean([eyes.tailored, eyes.builds].map(ten)),
    value: mean([eyes.insight, eyes.useful, eyes.worthPaying].map(ten))
  }
}

export const totalOf = marks =>
  Object.entries(WEIGHTS).reduce((sum, [key, weight]) => sum + (marks[key] * weight) / 100, 0)

/** Two graders who do not see each other; the mark is their average. */
export async function grade(owner, visit) {
  const input = `${truth(owner)}\n\n${record(visit)}`
  const call = ({ system, schema }) => ask({ model: GRADER, system, input, schema, what: 'grader' })
  const one = async () => {
    const [facts, eyes] = await Promise.all([call(FACTS), call(EYES)])
    return { facts, eyes, marks: marksOf(owner, facts, eyes) }
  }
  const pairs = await Promise.all([one(), one()])
  return remark(owner, { pairs })
}

/** A stored grade by today's rules: the graders' findings stay, only the counting is done again. */
export function remark(owner, { pairs }) {
  const again = pairs.map(({ facts, eyes }) => ({ facts, eyes, marks: marksOf(owner, facts, eyes) }))
  const marks = Object.fromEntries(Object.keys(WEIGHTS).map(key => [key, mean(again.map(pair => pair.marks[key]))]))
  return { marks, total: totalOf(marks), pairs: again }
}

const CHOOSE = {
  schema: objectOf({ why: string, better: oneOf('A', 'B', 'same') }),
  system: `You are the owner of the business below, hard to please and short of time. Two consultants visited you. Read both records and say which visit was worth
more to you: whose outcome is truer, tells you more that you had not noticed, and gives you more to do about it. Length is not worth. Say "same" only when you
really cannot choose.`
}

/** Which of two visits the owner would rather have had, asked in both orders, without saying which one is newer. */
export async function prefer(owner, older, newer) {
  const one = (a, b) =>
    ask({
      model: GRADER,
      ...CHOOSE,
      what: 'grader',
      input: `${truth(owner)}\n\n===== VISIT A =====\n${record(a)}\n\n===== VISIT B =====\n${record(b)}`
    })
  const [there, back] = await Promise.all([one(older, newer), one(newer, older)])
  const wins = { A: 0, same: 0.5, B: 1 }[there.better] + { A: 1, same: 0.5, B: 0 }[back.better]
  return { newerWins: wins / 2, why: [there.why, back.why] }
}
