import { Stage } from '@models/visit.model'

/** How many of the five header steps a stage has reached. */
export const STAGE_PROGRESS: Record<Stage, number> = {
  business: 1,
  know: 1,
  talk: 2,
  result: 5,
  hunt: 2,
  choose: 2,
  dig: 3,
  review: 4,
  finding: 5,
  report: 5,
}
