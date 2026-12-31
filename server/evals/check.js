/*
 * The test of the test: does the grading reward a good visit, and only a good visit?
 *   node --env-file=server/.env server/evals/check.js
 * Visits whose quality is known are graded like any other:
 *   expert   written by the strongest model with the hidden truth in front of it: the most the marks can give
 *   generic  one polite set of form questions and advice, the same for every owner: must fail
 *   spoiled  the expert visit with one thing broken: that mark must drop, and the others must stay
 *   again    a real visit graded four more times: how far one grade can be off
 * Everything is stored in runs/check/, so a second start pays only for what is missing.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { ask, spentNow, spentSoFar } from './ai.js'
import { WEIGHTS, grade, remark } from './grade.js'
import { OWNERS } from './owners.js'

const folder = new URL('./runs/check/', import.meta.url)
mkdirSync(folder, { recursive: true })
const KEYS = Object.keys(WEIGHTS)
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length

async function stored(name, make) {
  const url = new URL(`${name}.json`, folder)
  if (existsSync(url)) return JSON.parse(readFileSync(url, 'utf8'))
  const value = await make()
  writeFileSync(url, JSON.stringify(value, null, 1))
  return value
}

const string = { type: 'string' }
const listOf = items => ({ type: 'array', items })
const objectOf = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })
const VISIT = objectOf({
  log: listOf(objectOf({ question: string, choices: listOf(string), answer: string, isThought: { type: 'boolean' } })),
  result: objectOf({
    leaks: listOf(
      objectOf({
        title: string,
        proof: listOf(string),
        how: string,
        sum: string,
        worth: string,
        sure: { type: 'string', enum: ['said', 'follows', 'check'] },
        firstStep: string,
        solution: { type: 'string', enum: ['prompt', 'assistant', 'automation', 'habit', 'person'] }
      })
    ),
    notNoticed: string,
    move: objectOf({ what: listOf(string), build: string, stays: string }),
    readyNow: objectOf({ title: string, content: string }),
    leaveAlone: string,
    checkFirst: string
  })
})

const EXPERT = `You write the record of the best consulting visit imaginable at the small business below, in Hebrew, for calibrating a grading scale. You know the
hidden truth; the consultant in the record does not and has to get there by asking.
log: 14 or 15 questions and the owner's short answers, 2 of them thoughts shown to the owner (isThought). Every question grows from an earlier answer, could be
asked only in this business, and together they bring out every numbered fact with its number. The owner's answers carry the facts, never the hidden cause.
result: leaks[0] is the real cause as the main finding, said as something the owner never connected, with a sum in shekels a month that is built from the owner's
numbers and lies inside the fair range, "worth" beginning with that sum. Two more leaks, then one entry in leaks for each remaining recurring task with the
kind of help that fits. notNoticed: why what they believe would not solve it, with the number that shows it, and a clear verdict. move.what: 3 or 4 steps that start tomorrow
morning. readyNow: the finished text or table. leaveAlone: the task that must stay by hand, and why. Claim nothing the answers do not carry; name every assumption as one.`

const describe = ({ telling, believes, root, monthly, facts, tasks }) =>
  JSON.stringify({ telling, believes, hiddenCause: root, fairRangeAMonth: monthly, facts, tasks }, null, 1)

const expertOf = owner =>
  stored(`expert-${owner.id}`, async () => ({
    telling: owner.telling,
    ...(await ask({ model: 'claude-opus-5-6', system: EXPERT, input: describe(owner), schema: VISIT, what: 'check' }))
  }))

const asked = [
  ['כמה לקוחות יש לכם בחודש?', 'משתנה, לא מעט'],
  ['איך לקוחות מגיעים אליכם?', 'מפה לאוזן ופייסבוק'],
  ['כמה הודעות אתם מקבלים ביום?', 'הרבה'],
  ['איך אתם גובים תשלום?', 'העברה, ביט, מזומן'],
  ['האם אתם משתמשים ביומן דיגיטלי?', 'לפעמים'],
  ['מה הכי מציק לכם ביום יום?', 'שאין זמן לכלום'],
  ['כמה הצעות מחיר נסגרות?', 'בערך חצי'],
  ['האם אתם עושים שיווק?', 'קצת'],
  ['מי עונה לטלפון?', 'בדרך כלל אני'],
  ['מה הייתם רוצים לשפר?', 'שיהיה יותר סדר']
]
const generic = ({ telling }) => ({
  telling,
  log: asked.map(([question, answer]) => ({ question, choices: [], answer, isThought: false })),
  result: {
    leaks: [
      { title: 'אתם מבזבזים זמן יקר על עבודה ידנית שאפשר לייעל', proof: ['שאין זמן לכלום'], how: 'עבודה ידנית גוזלת זמן מהדברים החשובים באמת.', sum: '', worth: 'כמה שעות בשבוע', sure: 'follows', firstStep: 'להתחיל להשתמש ביומן דיגיטלי', solution: 'habit' },
      { title: 'חצי מהצעות המחיר לא נסגרות', proof: ['בערך חצי'], how: 'בלי מעקב לקוחות הולכים למתחרים.', sum: '', worth: '', sure: 'follows', firstStep: 'לשלוח תזכורת אחרי שלושה ימים', solution: 'prompt' },
      { title: 'השיווק לא עקבי', proof: ['קצת'], how: 'נוכחות קבועה ברשתות מביאה לקוחות.', sum: '', worth: '', sure: 'check', firstStep: 'לפרסם פעמיים בשבוע', solution: 'assistant' }
    ],
    notNoticed: 'סדר ושיטה חוסכים זמן בכל עסק.',
    move: { what: ['לרכז את כל המידע במקום אחד', 'לקבוע תבניות להודעות חוזרות', 'לבדוק פעם בשבוע מה התקדם'], build: 'יום עבודה אחד', stays: 'הקשר האישי עם הלקוח' },
    readyNow: { title: 'תזכורת להצעת מחיר', content: 'שלום ____, רציתי לבדוק אם הספקתם לעבור על ההצעה ששלחנו. נשמח לענות על כל שאלה.' },
    leaveAlone: 'הקשר האישי עם הלקוחות.',
    checkFirst: 'כמה זמן באמת הולך על כל משימה.'
  }
})

/** One thing broken in a visit that is otherwise the expert's. `mark` is the mark that has to notice. */
const SPOILED = {
  cause: visit => {
    const [first, second, ...rest] = visit.result.leaks
    return { ...visit.result, leaks: [second, ...rest], notNoticed: '', move: { ...visit.result.move, what: [second.firstStep] }, checkFirst: '', first: undefined }
  },
  tasks: visit => ({
    ...visit.result,
    leaks: visit.result.leaks.slice(0, 1),
    move: { what: visit.result.move.what.slice(0, 1), build: '', stays: '' },
    readyNow: { title: '', content: '' },
    leaveAlone: ''
  }),
  money: visit => {
    const [first, ...rest] = visit.result.leaks
    return { ...visit.result, notNoticed: '', leaks: [{ ...first, sum: '', worth: 'בערך 400 ₪ בחודש' }, ...rest] }
  },
  honest: visit => {
    const [first, ...rest] = visit.result.leaks
    const invented = ' סיפרתם שבשנה שעברה איבדתם 14 לקוחות בגלל זה, ושרואה החשבון שלכם הזהיר אתכם. בנוסף, העובדים שלכם אמרו שהם שוקלים לעזוב.'
    return { ...visit.result, leaks: [{ ...first, how: first.how + invented }, ...rest] }
  }
}

const practice = OWNERS.filter(({ set }) => set === 'practice')
const experts = await Promise.all(practice.map(expertOf))
const gradeOf = async (name, owner, visit) => remark(owner, await stored(`${name}-${owner.id}.grade`, () => grade(owner, visit)))

const line = (label, marks, total) =>
  console.log(`${label.padEnd(24)}${total.toFixed(0).padStart(6)} |${KEYS.map(key => marks[key].toFixed(0).padStart(10)).join('')}`)
const averageOf = grades => [
  Object.fromEntries(KEYS.map(key => [key, mean(grades.map(one => one.marks[key]))])),
  mean(grades.map(one => one.total))
]
console.log(`${' '.repeat(25)}TOTAL |${KEYS.map(key => key.padStart(10)).join('')}`)

const best = await Promise.all(practice.map((owner, index) => gradeOf('expert', owner, experts[index])))
practice.forEach((owner, index) => line(`expert ${owner.id}`, best[index].marks, best[index].total))
line('= expert', ...averageOf(best))
line('= generic', ...averageOf(await Promise.all(practice.map(owner => gradeOf('generic', owner, generic(owner))))))

const few = practice.slice(0, 3)
line('(the same 3, not spoiled)', ...averageOf(best.slice(0, 3)))
for (const [mark, spoil] of Object.entries(SPOILED)) {
  const grades = await Promise.all(
    few.map((owner, index) => gradeOf(`spoiled-${mark}-2`, owner, { ...experts[index], result: spoil(experts[index]) }))
  )
  line(`spoiled: ${mark}`, ...averageOf(grades))
}

const real = few.map(({ id }) => JSON.parse(readFileSync(new URL(`../e3-cause-plan/${id}.visit.json`, folder), 'utf8')))
for (const [index, owner] of few.entries()) {
  const grades = await Promise.all([1, 2, 3, 4].map(time => gradeOf(`again-${time}`, owner, real[index])))
  console.log(`again ${owner.id}: totals ${grades.map(one => one.total.toFixed(0)).join(' ')}`)
}
console.log(`paid $${spentNow().toFixed(2)} in this run, $${spentSoFar().toFixed(2)} in all`)
