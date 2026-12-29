import { Cursor, Finding, Problem } from '@models/visit.model'

/** The most steps one process can hold; the server refuses more. */
export const MAX_STEPS = 20

/** The most problems one visit can check; the server refuses more. */
export const MAX_PROBLEMS = 3

/** The six screens of the deep check of one problem. */
export const DIG_SCREENS = ['tell', 'steps', 'probe-1', 'probe-2', 'numbers', 'ready'] as const

export type DigScreen = (typeof DIG_SCREENS)[number]

/** An old visit stands on the steps when it has any, and otherwise on the telling. */
export function digScreen(problem: Problem | undefined, cursor: Cursor): DigScreen {
  const known = DIG_SCREENS.find((screen) => screen === cursor.question)
  if (known) return known
  return cursor.question && problem?.steps.length ? 'steps' : 'tell'
}

function move(cursor: Cursor, question: DigScreen): Cursor {
  return { ...cursor, stage: 'dig', question }
}

/** The screen after the one at `cursor`; `null` after the last one. */
export function nextScreen(problem: Problem, cursor: Cursor): Cursor | null {
  const next = DIG_SCREENS[DIG_SCREENS.indexOf(digScreen(problem, cursor)) + 1]
  return next ? move(cursor, next) : null
}

/** Before the first screen is the choice of the problem. */
export function previousScreen(problem: Problem, cursor: Cursor): Cursor {
  const previous = DIG_SCREENS[DIG_SCREENS.indexOf(digScreen(problem, cursor)) - 1]
  return previous ? move(cursor, previous) : { ...move(cursor, 'tell'), stage: 'choose' }
}

/**
 * Whether the deep check of a problem was finished. A problem checked before the six screens existed
 * has no `told`, and counts once it has steps and the visit has a finding.
 */
export function isChecked(problem: Problem, finding: Finding | null): boolean {
  if (problem.owner && problem.access) return true
  return problem.told === undefined && problem.steps.length > 0 && finding !== null
}
