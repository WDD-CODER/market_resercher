/** Which kind of solution fits a task: the simplest one that works. */
import { TextKey } from '@content/he'
import { Problem, ProcessStep, Solution } from '@models/visit.model'
import { text } from './format'
import { groupOf } from './rank'

const DAY_MINUTES = 1440

export const SOLUTIONS: Solution[] = ['prompt', 'assistant', 'automation']

/** The name of each kind, for the templates. */
export const SOLUTION_KEYS: Record<Solution, TextKey> = {
  prompt: 'solution.prompt',
  assistant: 'solution.assistant',
  automation: 'solution.automation',
}

/** A supplier does not use the business's solution, so only the business's own people count. */
function severalPeople(problem: Problem): boolean {
  const people = problem.steps
    .map((step) => step.who.trim())
    .filter((who) => who && who !== text.t('who.supplier'))
  return new Set(people).size > 1
}

/** `null` for what stays with people. */
export function solutionOf(step: ProcessStep, problem: Problem): Solution | null {
  if (step.kind === 'decide' || step.kind === 'human') return null
  if (groupOf(step, problem) === 'people') return null
  if (step.solution) return step.solution

  // A reminder starts by itself; a lookup only reads from a system.
  const waits = step.customerWaiting && step.waitMinutes >= DAY_MINUTES
  const writes = step.tool === 'system' && step.kind !== 'lookup'
  if (step.kind === 'chase' || waits || writes) return 'automation'
  if (step.kind === 'lookup' || step.lookedFor.trim() || severalPeople(problem)) return 'assistant'
  return 'prompt'
}

/* The word itself, with the letters Hebrew puts before it: the word for delivery only contains it. */
const SUPPLIER = /(?<![א-ת])[ושמלבכה]{0,3}ספק(ים|ית|יות|י)?(?![א-ת])/

/** What is sent waits for a person's yes, unless it only goes to a supplier. */
export function needsApproval(step: ProcessStep): boolean {
  if (step.kind !== 'message' && step.kind !== 'chase') return false
  return !SUPPLIER.test(step.text) || step.text.includes('לקוח')
}

/** The words of a reason, with the approval where one is needed. */
export function withApproval(words: string, step: ProcessStep): string {
  return needsApproval(step) ? `${words}, ${text.t('reason.approve')}` : words
}
