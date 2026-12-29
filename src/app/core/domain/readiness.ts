/** Whether the owner can begin, and what is missing. It only informs; nothing waits for it. */
import { TextKey } from '@content/he'
import { Helper, Problem, Visit } from '@models/visit.model'
import { findingParts } from './finding'
import { text } from './format'

export interface Readiness {
  information: TextKey
  access: TextKey
  sensitive: TextKey
  owner: TextKey
}

const STRONG = 'רגיש|בריאות|רפואי|אשראי|תעודת זהות'
const STRONG_TOLD = new RegExp(STRONG)
const SENSITIVE = new RegExp(`${STRONG}|תשלום|תשלומים|כסף|פרטי|לקוחות`)

/*
 * A denial counts only when it is about the sensitive thing itself: nothing but these words may stand
 * between the two, so that "we have no backup and there are sensitive details" denies nothing.
 */
const BETWEEN = [
  'לנו|לי|אצלנו|אצלי|כאן|שום|כל|בכלל|ממש|יש|מדובר|או|של|לקוחות',
  'שומרים|שומר|שומרת|מחזיקים|מחזיק|אוספים|אוסף',
  'מידע|במידע|פרטים|בפרטים|פרטי|נתונים|בנתונים|דבר|משהו|חומר|אישי|אישיים',
  STRONG,
].join('|')
const DENIED = new RegExp(
  [
    `(?<![א-ת])[וש]?(?:אין|שום|בלי|ללא|לא)(?:\\s+(?:${BETWEEN}))*?\\s+[והבלמש]{0,2}(?:${STRONG})[א-ת]*`,
    // the same said backwards: "sensitive information we have none"
    'רגיש[א-ת]*\\s+אין(?:\\s+(?:לנו|אצלנו))?(?=\\s*(?:[.,;!]|$))',
  ].join('|'),
  'g',
)

function helper(value: Helper | undefined, outside: TextKey = 'ready.outside'): TextKey {
  if (!value || value === 'unknown') return 'ready.unknown'
  return value === 'outside' ? outside : `ready.${value}`
}

/** From the sixth subject; words that say neither yes nor no are left to be checked. */
function sensitive(visit: Visit): TextKey {
  const fact = visit.profile?.facts.find((entry) => entry.id === 'risk')
  if (!fact || fact.unknown) return 'ready.unknown'
  const told = fact.summary || fact.answer
  const denied = told.match(DENIED) ?? []
  const rest = told.replace(DENIED, ' ')
  if (denied.length === 0) return SENSITIVE.test(rest) ? 'ready.sensitive' : 'ready.unknown'
  if (STRONG_TOLD.test(rest)) return 'ready.sensitive'
  // Denying one kind, such as card details, does not say that nothing is sensitive.
  return denied.some((words) => words.includes('רגיש')) ? 'ready.notSensitive' : 'ready.unknown'
}

export function readinessOf(
  visit: Visit,
  problem: Problem | undefined = findingParts(visit)?.problem,
): Readiness | null {
  if (!problem) return null
  return {
    information: `ready.info${problem.info}`,
    access: helper(problem.access),
    sensitive: sensitive(visit),
    owner: helper(problem.owner, 'ready.outsideOwner'),
  }
}

/** The four lines, as the finding, the report and the hand-off say them. */
export function readinessLines(ready: Readiness): string[] {
  return [
    text.t('ready.information', { value: text.t(ready.information) }),
    text.t('ready.access', { value: text.t(ready.access) }),
    text.t('ready.data', { value: text.t(ready.sensitive) }),
    text.t('ready.owner', { value: text.t(ready.owner) }),
  ]
}
