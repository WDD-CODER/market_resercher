import { Finding, Problem, ProcessStep, StepKind, Visit } from '@models/visit.model'
import type { AiWording } from '@services/ai.service'
import { stepHours } from './estimate'
import { formatHours, formatWait, text } from './format'
import { Ranked, problemStep, rank, runnersUp } from './rank'

const DAY_MINUTES = 1440
const STEP_KINDS: StepKind[] = [
  'retype',
  'chase',
  'message',
  'schedule',
  'lookup',
  'decide',
  'human',
]
const fixedAfter = () => STEP_KINDS.map((kind) => text.t(`finding.after.${kind}`))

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

/* Wording that is not the fixed one came from the AI, and stays while it is still about the same things. */
export function keptFinding(visit: Visit): Finding | null {
  const old = visit.finding
  const first = rank(visit.problems, visit.business).at(0)?.problem
  if (old && first?.id === old.problemId && !fixedAfter().includes(old.after)) {
    const known = [
      ...visit.problems.flatMap((problem) => problem.steps.map((step) => step.id)),
      ...visit.hunt.map((answer) => answer.promptId),
    ]
    const stepStands = first.steps.some((step) => step.id === old.stepId)
    if (stepStands && old.sources.every((source) => known.includes(source))) return old
  }
  return rewrittenFinding(visit)
}

/**
 * The visit with the AI's wording about the problem that ranks first. The proposed scores are taken only
 * when `propose` is set and Dan has not scored the problem. When they move another problem to the front,
 * that one gets the fixed wording.
 */
export function wordedVisit(visit: Visit, wording: AiWording, propose: boolean): Visit {
  const base = rewrittenFinding(visit)
  if (!base) return visit

  const problems = visit.problems.map((problem) => {
    if (problem.id !== base.problemId) return problem
    const unscored = [problem.ease, problem.info, problem.safety].every((score) => score === 2)
    return {
      ...problem,
      title: wording.problemTitle,
      ...(propose && unscored ? wording.scores : {}),
    }
  })
  const next = { ...visit, problems }
  const ranked = rank(problems, visit.business)
  if (ranked[0].problem.id !== base.problemId) return { ...next, finding: rewrittenFinding(next) }

  const collectFirst = ranked.every(({ problem }) => problem.info === 1)
  const headline = collectFirst
    ? `${wording.headline} ${text.t('finding.collectFirst')}`
    : wording.headline
  const { before, after, sources } = wording
  return { ...next, finding: { ...base, headline, before, after, sources } }
}

/** The finding as the review opens: Dan's own text is never replaced. */
export function openedFinding(visit: Visit): Finding | null {
  const old = visit.finding
  if (!old?.edited) return keptFinding(visit)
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
