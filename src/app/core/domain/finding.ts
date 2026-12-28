import { Finding, Problem, ProcessStep } from '@models/visit.model'
import { stepHours } from './estimate'
import { formatHours, formatWait, text } from './format'
import { Ranked, problemStep } from './rank'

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

/** The finding in fixed wording, for a visit without AI. */
export function templateFinding(ranked: Ranked[]): Finding | null {
  const first = ranked.at(0)?.problem
  const step = first ? problemStep(first) : null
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
