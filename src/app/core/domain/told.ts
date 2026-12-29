/** A case told freely, as steps; used when the AI does not split it. */
import { ProcessStep } from '@models/visit.model'

/** The most steps a told case becomes; more can be added by hand. */
export const MAX_TOLD_STEPS = 8

/** What the telling can say about a step. */
export type StepDraft = Pick<
  ProcessStep,
  'text' | 'who' | 'tool' | 'kind' | 'activeMinutes' | 'waitMinutes'
>

export function newStep(part: Partial<ProcessStep> = {}): ProcessStep {
  return {
    id: crypto.randomUUID(),
    text: '',
    who: '',
    tool: null,
    kind: 'human',
    activeMinutes: null,
    waitMinutes: 0,
    customerWaiting: false,
    lookedFor: '',
    typedTwice: false,
    decision: '',
    group: null,
    ...part,
  }
}

/** One step per line or sentence; what is past the last step stays in it. */
export function stepsFromTold(told: string): StepDraft[] {
  const lines = told
    .split(/\n|(?<=[.!?])\s+/)
    .map((line) => line.trim().replace(/[.!?]+$/, ''))
    .filter(Boolean)
  const kept = lines.slice(0, MAX_TOLD_STEPS)
  if (lines.length > MAX_TOLD_STEPS) {
    kept[MAX_TOLD_STEPS - 1] = lines.slice(MAX_TOLD_STEPS - 1).join('. ')
  }
  return kept.map((text) => ({
    text,
    who: '',
    tool: null,
    kind: 'human',
    activeMinutes: null,
    waitMinutes: 0,
  }))
}
