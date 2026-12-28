import { StepKind } from '@models/visit.model'

/** The part of a step's time that a solution can save. Judgment, not measured data: Dan corrects it here. */
export const SHARES: Record<StepKind, { cautious: number; expected: number }> = {
  retype: { cautious: 0.6, expected: 0.9 },
  chase: { cautious: 0.6, expected: 0.9 },
  message: { cautious: 0.5, expected: 0.8 },
  schedule: { cautious: 0.5, expected: 0.8 },
  lookup: { cautious: 0.4, expected: 0.7 },
  decide: { cautious: 0, expected: 0.2 },
  human: { cautious: 0, expected: 0 },
}
