import { Cursor, Problem } from '@models/visit.model'

/** The six screens of the deep check of one problem. */
export const DIG_SCREENS = ['tell', 'steps', 'probe-1', 'probe-2', 'numbers', 'ready'] as const

export type DigScreen = (typeof DIG_SCREENS)[number]

/** An old visit stands on the steps when it has any, and otherwise on the telling. */
export function digScreen(problem: Problem | undefined, cursor: Cursor): DigScreen {
  const known = DIG_SCREENS.find((screen) => screen === cursor.question)
  if (known) return known
  return cursor.question && problem?.steps.length ? 'steps' : 'tell'
}

/** The most steps one process can hold; the server refuses more. */
export const MAX_STEPS = 20

export const DIG_QUESTIONS = [
  'trigger',
  'step-what',
  'step-work',
  'step-wait',
  'marks',
  'exception',
  'loss',
  'cases',
] as const

export type DigQuestion = (typeof DIG_QUESTIONS)[number]

/** A cursor with no known question stands at the first one. */
export function digQuestion(cursor: Cursor): DigQuestion {
  return DIG_QUESTIONS.find((question) => question === cursor.question) ?? 'trigger'
}

function move(cursor: Cursor, question: DigQuestion, step = cursor.step): Cursor {
  return { ...cursor, stage: 'dig', question, step }
}

/**
 * The question after the one at `cursor`. The three step questions go round until `endOfSteps`.
 * After `cases` comes the next problem; a `problem` past the last one means the deep check is over.
 */
export function nextQuestion(problem: Problem, cursor: Cursor): Cursor {
  switch (digQuestion(cursor)) {
    case 'trigger':
      return move(cursor, 'step-what', 0)
    case 'step-what':
      // A full process has nothing left to describe.
      if (cursor.step >= MAX_STEPS) return endOfSteps(cursor)
      return move(cursor, 'step-work')
    case 'step-work':
      return move(cursor, 'step-wait')
    case 'step-wait':
      return move(cursor, 'step-what', cursor.step + 1)
    case 'marks':
      return move(cursor, 'exception')
    case 'exception':
      return move(cursor, 'loss')
    case 'loss':
      return move(cursor, 'cases')
    case 'cases':
      return { ...move(cursor, 'trigger', 0), problem: cursor.problem + 1 }
  }
}

/** `problem` is the one at `cursor`; before the first question of the first one is the choice. */
export function previousQuestion(problem: Problem, cursor: Cursor): Cursor {
  const last = Math.max(0, problem.steps.length - 1)
  switch (digQuestion(cursor)) {
    case 'trigger':
      if (cursor.problem === 0) return { ...move(cursor, 'trigger', 0), stage: 'choose' }
      return { ...move(cursor, 'cases', 0), problem: cursor.problem - 1 }
    case 'step-what':
      return cursor.step === 0
        ? move(cursor, 'trigger', 0)
        : move(cursor, 'step-wait', cursor.step - 1)
    case 'step-work':
      return move(cursor, 'step-what')
    case 'step-wait':
      return move(cursor, 'step-work')
    case 'marks':
      return problem.steps.length ? move(cursor, 'step-wait', last) : move(cursor, 'step-what', 0)
    case 'exception':
      return move(cursor, 'marks')
    case 'loss':
      return move(cursor, 'exception')
    case 'cases':
      return move(cursor, 'loss')
  }
}

/** "That was the end": on to the closing questions. */
export function endOfSteps(cursor: Cursor): Cursor {
  return move(cursor, 'marks')
}

/** Removes the step at `cursor`; the screen stays on the same place in the process. */
export function withoutStep(
  problem: Problem,
  cursor: Cursor,
): { problem: Problem; cursor: Cursor } {
  const steps = problem.steps.filter((_, index) => index !== cursor.step)
  return {
    problem: { ...problem, steps },
    cursor: move(cursor, 'step-what', Math.min(cursor.step, steps.length)),
  }
}
