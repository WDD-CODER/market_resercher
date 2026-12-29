import { AiError, DATA_RULE, dataBlock, objectOf } from './claude.js'

const TIME_LIMIT_MS = 20000
const MOST = 8
const MAX_TEXT = 200
const DAY_MINUTES = 1440

const WHO = ['אני', 'עובד', 'ספק', 'מישהו אחר']
const TOOLS = ['whatsapp', 'phone', 'email', 'paper', 'excel', 'system']
const KINDS = ['retype', 'chase', 'message', 'schedule', 'lookup', 'decide', 'human']

const string = { type: 'string' }
const oneOf = values => ({ type: 'string', enum: values })
const integer = { type: 'integer' }

const SCHEMA = objectOf({
  steps: {
    type: 'array',
    items: objectOf({
      text: string,
      who: oneOf([...WHO, '']),
      tool: oneOf([...TOOLS, 'none']),
      kind: oneOf(KINDS),
      activeMinutes: integer,
      waitMinutes: integer
    })
  }
})

const SYSTEM = `A small business owner told the last case of one problem. Split it into steps, in the order told,
at most ${MOST}. For each step write, from what was said only:
- text: what was done, short, in Hebrew
- who: who did it, or "" when it was not said
- tool: what it was done with, or "none" when it was not said
- kind: the kind of work
- activeMinutes: the minutes of work, or 0 when no time was said
- waitMinutes: the minutes of waiting after the step (a day is ${DAY_MINUTES}), or 0 when no wait was said
Never guess a number.
${DATA_RULE}`

const WORD_NUMBERS = {
  אחד: 1, אחת: 1, שני: 2, שתי: 2, שניים: 2, שתיים: 2, שלוש: 3, שלושה: 3, ארבע: 4, ארבעה: 4, חמש: 5, חמישה: 5,
  שש: 6, שישה: 6, שבע: 7, שבעה: 7, שמונה: 8, תשע: 9, תשעה: 9, עשר: 10, עשרה: 10
}
/* A length of time said in words, without a number. */
const PHRASES = [
  ['רבע שעה', 15], ['חצי שעה', 30], ['שעה', 60], ['שעתיים', 120], ['יום', DAY_MINUTES], ['יומיים', 2 * DAY_MINUTES],
  ['שבוע', 7 * DAY_MINUTES], ['שבועיים', 14 * DAY_MINUTES]
]
/* What a number counts, when the unit appears in the telling. */
const UNITS = [[/שעה|שעות/, 60], [/יום|ימים/, DAY_MINUTES], [/שבוע/, 7 * DAY_MINUTES]]

const numbersIn = text => (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map(number => Number(number.replace(/,/g, '')))

/* Every length of time, in minutes, that the telling can mean. */
function timesIn(told) {
  const words = told.split(/[^\p{L}]+/u).map(word => WORD_NUMBERS[word.replace(/^[ובלמה]/, '')] ?? WORD_NUMBERS[word])
  const numbers = [...numbersIn(told), ...words.filter(Boolean)]
  const units = [1, ...UNITS.filter(([said]) => said.test(told)).map(([, minutes]) => minutes)]
  const phrases = PHRASES.filter(([phrase]) => told.includes(phrase)).map(([, minutes]) => minutes)
  return new Set([...numbers.flatMap(number => units.map(unit => Math.round(number * unit))), ...phrases])
}

/** The case as 1 to 8 steps; a time or a number the owner never said is left out. */
export async function splitSteps({ ask, told }) {
  const answer = await ask({
    system: SYSTEM,
    input: dataBlock({ told }),
    schema: SCHEMA,
    timeoutMs: TIME_LIMIT_MS,
    effort: 'low'
  })

  const times = timesIn(told)
  const numbers = new Set(numbersIn(told))
  const said = minutes => (Number.isInteger(minutes) && minutes > 0 && times.has(minutes) ? minutes : 0)
  const onlySaid = text =>
    text.replace(/\d+(?:[.,]\d+)*/g, number => (numbers.has(numbersIn(number)[0]) ? number : '')).replace(/\s+/g, ' ')

  const steps = (Array.isArray(answer?.steps) ? answer.steps : [])
    .filter(step => typeof step?.text === 'string' && step.text.trim())
    .slice(0, MOST)
    .map(({ text, who, tool, kind, activeMinutes, waitMinutes }) => ({
      text: onlySaid(text).trim().slice(0, MAX_TEXT),
      who: WHO.includes(who) ? who : '',
      tool: TOOLS.includes(tool) ? tool : null,
      kind: KINDS.includes(kind) ? kind : 'human',
      activeMinutes: said(activeMinutes) || null,
      waitMinutes: said(waitMinutes)
    }))
    .filter(step => step.text)
  if (!steps.length) throw new AiError('bad_answer')

  return { steps }
}
