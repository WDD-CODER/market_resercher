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

const NOT_SENSITIVE = /(אין|שום|בלי|ללא)[^.,]{0,25}רגיש/
const SENSITIVE = /רגיש|בריאות|רפואי|אשראי|תשלום|תשלומים|כסף|תעודת זהות|פרטי|לקוחות/

function helper(value: Helper | undefined, outside: TextKey = 'ready.outside'): TextKey {
  if (!value || value === 'unknown') return 'ready.unknown'
  return value === 'outside' ? outside : `ready.${value}`
}

/** From the sixth subject; words that say neither yes nor no are left to be checked. */
function sensitive(visit: Visit): TextKey {
  const fact = visit.profile?.facts.find((entry) => entry.id === 'risk')
  if (!fact || fact.unknown) return 'ready.unknown'
  const told = fact.summary || fact.answer
  if (NOT_SENSITIVE.test(told)) return 'ready.notSensitive'
  return SENSITIVE.test(told) ? 'ready.sensitive' : 'ready.unknown'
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
