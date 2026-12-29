import { Finding, HuntAnswer, Problem, ProcessStep, StepKind, Visit } from '@models/visit.model'
import type { AiWording } from '@services/ai.service'
import { stepHours } from './estimate'
import { formatHours, formatWait, text } from './format'
import { Ranked, problemStep, rank, runnersUp } from './rank'

const DAY_MINUTES = 1440

/** The ranking of the problems whose process was told; only they can have a finding. */
export function rankTold(visit: Visit): Ranked[] {
  return rank(
    visit.problems.filter((problem) => problem.steps.length > 0),
    visit.business,
  )
}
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
  const hours = stepHours(step, problem.casesPerMonth) ?? 0
  return hours < 0.5
    ? text.t('finding.start', values)
    : text.t('finding.saving', { ...values, hours: formatHours(hours) })
}

const MIN_WORDS = 5

const isSentence = (words: string) => words.trim().split(/\s+/).length >= MIN_WORDS

/** How the step works today: who does it, for how long and what waits after it. */
function todayOf(step: ProcessStep): string {
  const who = step.who.trim()
  const known = who && who !== text.t('who.me') ? who : text.t(who ? 'who.owner' : 'who.someone')
  const time =
    step.activeMinutes === null ? '' : text.t('finding.todayTime', { n: step.activeMinutes })
  const wait =
    step.waitMinutes >= 60
      ? text.t('finding.todayWait', { wait: formatWait(step.waitMinutes) })
      : ''
  return `${text.t('finding.today', { who: known, step: step.text })}${time}${wait}.`
}

/** The headline, with what to collect first when no problem has its information yet. */
function withCollectFirst(headline: string, ranked: Ranked[]): string {
  const sentence = text.t('finding.collectFirst')
  const bare = headline.replace(` ${sentence}`, '')
  return ranked.every(({ problem }) => problem.info === 1) ? `${bare} ${sentence}` : bare
}

/*
 * A short mark of the facts behind the AI's wording. The title and the scores are left out: the AI
 * sets them itself, and they change no figure in the text.
 */
function basisOf(problem: Problem, hunt: HuntAnswer[]): string {
  const facts = JSON.stringify([
    problem.trigger,
    problem.exception,
    problem.exceptionsLastMonth,
    problem.lossesLastMonth,
    problem.casesPerMonth,
    // Only what a newer visit holds is added, so that the wording of an older one stands.
    ...(problem.probes?.length ? [problem.probes] : []),
    problem.steps.map((step) => [
      step.id,
      step.text,
      step.who,
      step.tool,
      step.kind,
      step.activeMinutes,
      step.waitMinutes,
      step.customerWaiting,
      step.lookedFor,
      step.typedTwice,
      step.decision,
    ]),
    hunt.map((answer) => [
      answer.promptId,
      answer.isProblem,
      answer.choice,
      answer.note,
      answer.timesLastMonth,
      answer.bother,
    ]),
  ])
  let hash = 0
  for (let index = 0; index < facts.length; index++) {
    hash = (Math.imul(hash, 31) + facts.charCodeAt(index)) | 0
  }
  return (hash >>> 0).toString(36)
}

/** The finding in fixed wording, for a visit without AI. `stepId` is the step Dan tapped. */
export function templateFinding(ranked: Ranked[], stepId: string | null = null): Finding | null {
  const first = ranked.at(0)?.problem
  const step = first
    ? (first.steps.find((entry) => entry.id === stepId) ?? problemStep(first))
    : null
  if (!first || !step) return null

  return {
    problemId: first.id,
    stepId: step.id,
    headline: withCollectFirst(headlineOf(first, step), ranked),
    before: todayOf(step),
    after: text.t(`finding.after.${step.kind}`),
    sources: [step.id],
    edited: false,
    nextMeeting: null,
  }
}

/** The ranking with the problem of the finding first. */
function rankedForFinding(visit: Visit): Ranked[] {
  const ranked = rankTold(visit)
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
    later: runnersUp(ranked, visit.hunt, visit.prompts),
  }
}

/** The fixed wording for the first ranked problem; the tapped step and the agreed date stay. */
export function rewrittenFinding(visit: Visit): Finding | null {
  const ranked = rankTold(visit)
  const old = visit.finding
  const tapped = old && ranked.at(0)?.problem.id === old.problemId ? old.stepId : null
  const made = templateFinding(ranked, tapped)
  if (!made) return null
  const kept = { ...made, nextMeeting: old?.nextMeeting ?? null }
  return old?.partial ? { ...kept, partial: true } : kept
}

/* Wording that is not the fixed one came from the AI, and stays while the facts behind it do. */
export function keptFinding(visit: Visit): Finding | null {
  const old = visit.finding
  const ranked = rankTold(visit)
  const first = ranked.at(0)?.problem
  if (old && first?.id === old.problemId && !fixedAfter().includes(old.after)) {
    const step = first.steps.find((entry) => entry.id === old.stepId)
    if (step && old.basis === basisOf(first, visit.hunt)) {
      const before = isSentence(old.before) ? old.before : todayOf(step)
      return { ...old, headline: withCollectFirst(old.headline, ranked), before }
    }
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
  const ranked = rankTold(next)
  if (ranked[0].problem.id !== base.problemId) return { ...next, finding: rewrittenFinding(next) }

  const headline = withCollectFirst(wording.headline, ranked)
  const { after, sources } = wording
  const before = isSentence(wording.before) ? wording.before : base.before
  const basis = basisOf(ranked[0].problem, visit.hunt)
  return { ...next, finding: { ...base, headline, before, after, sources, basis } }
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
  if (!made) return null
  const marked = { ...made, nextMeeting: old.nextMeeting }
  return old.partial ? { ...marked, partial: true } : marked
}
