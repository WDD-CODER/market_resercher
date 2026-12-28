import { Finding, Problem, ProcessStep, Visit } from '@models/visit.model'
import { stepHours } from './estimate'
import { formatHours, formatWait, text } from './format'
import { Ranked, problemStep, rank, runnersUp } from './rank'

const DAY_MINUTES = 1440

function headlineOf(problem: Problem, step: ProcessStep): string {
  const values = { title: problem.title, step: step.text }
  if (step.customerWaiting && step.waitMinutes >= DAY_MINUTES) {
    return text.t('finding.waiting', { ...values, wait: formatWait(step.waitMinutes) })
  }
  const hours = formatHours(stepHours(step, problem.casesPerMonth) ?? 0)
  return hours === '0'
    ? text.t('finding.start', values)
    : text.t('finding.saving', { ...values, hours })
}

/** The finding in fixed wording, for a visit without AI. `stepId` is the step Dan tapped. */
export function templateFinding(ranked: Ranked[], stepId: string | null = null): Finding | null {
  const first = ranked.at(0)?.problem
  const step = first
    ? (first.steps.find((entry) => entry.id === stepId) ?? problemStep(first))
    : null
  if (!first || !step) return null

  const headline = headlineOf(first, step)
  const collectFirst = ranked.every(({ problem }) => problem.info === 1)
  return {
    problemId: first.id,
    stepId: step.id,
    headline: collectFirst ? `${headline} ${text.t('finding.collectFirst')}` : headline,
    before: step.text,
    after: text.t(`finding.after.${step.kind}`),
    sources: [step.id],
    edited: false,
    nextMeeting: null,
  }
}

/** The ranking with the problem of the finding first. */
function rankedForFinding(visit: Visit): Ranked[] {
  const ranked = rank(visit.problems, visit.business)
  const about = (entry: Ranked) => entry.problem.id === visit.finding?.problemId
  return [...ranked.filter(about), ...ranked.filter((entry) => !about(entry))]
}

/** What the finding is about, its numbers and what comes after it. */
export function findingParts(visit: Visit) {
  const ranked = rankedForFinding(visit)
  const main = ranked.at(0)
  if (!main) return null
  return {
    problem: main.problem,
    figures: main.estimate,
    later: runnersUp(ranked, visit.hunt),
  }
}

/** The fixed wording for the first ranked problem; the tapped step and the agreed date stay. */
export function rewrittenFinding(visit: Visit): Finding | null {
  const ranked = rank(visit.problems, visit.business)
  const old = visit.finding
  const tapped = old && ranked.at(0)?.problem.id === old.problemId ? old.stepId : null
  const made = templateFinding(ranked, tapped)
  return made && { ...made, nextMeeting: old?.nextMeeting ?? null }
}

/** The finding as the review opens: Dan's own text is never replaced. */
export function openedFinding(visit: Visit): Finding | null {
  const old = visit.finding
  if (!old?.edited) return rewrittenFinding(visit)
  const stands = visit.problems.some(
    (problem) =>
      problem.id === old.problemId && problem.steps.some((step) => step.id === old.stepId),
  )
  if (stands) return old
  const made = rewrittenFinding(visit)
  return made && { ...old, problemId: made.problemId, stepId: made.stepId, sources: made.sources }
}

/** The finding with another step of its problem marked; edited text stays. */
export function findingAt(visit: Visit, stepId: string): Finding | null {
  const old = visit.finding
  if (!old) return null
  if (old.edited) return { ...old, stepId, sources: [stepId] }
  const made = templateFinding(rankedForFinding(visit), stepId)
  return made && { ...made, nextMeeting: old.nextMeeting }
}
