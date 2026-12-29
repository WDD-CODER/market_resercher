import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { TextKey } from '@content/he'
import {
  Business,
  HuntAnswer,
  Problem,
  ProcessStep,
  Score,
  TaskGroup,
  Visit,
} from '@models/visit.model'
import { Estimate, Range, estimate, stepSaving } from './estimate'
import { SHARES } from './shares'

const DAY_MINUTES = 1440
const PRESELECTED = 3
const RUNNERS_UP = 2

export interface Ranked {
  problem: Problem
  estimate: Estimate
  value: Score
  total: number
}

export interface SortedTask {
  step: ProcessStep
  problem: Problem
  saving: Range | null
  reasonKey: TextKey
}

function valueOf(amount: number | null, highest: number): Score {
  if (amount === null || highest <= 0) return 1
  const percent = (amount * 100) / highest
  if (percent >= 67) return 3
  return percent >= 33 ? 2 : 1
}

/** Best first. Equal totals go by expected hours, then by the order chosen in the visit. */
export function rank(problems: Problem[], business: Business): Ranked[] {
  const byMoney = business.hourlyCost !== null && business.averageSale !== null
  const measured = problems.map((problem) => {
    const figures = estimate(problem, business)
    const { money, atStake, saved } = figures
    let amount = saved?.expected ?? null
    if (byMoney) {
      amount = money === null && atStake === null ? null : (money?.expected ?? 0) + (atStake ?? 0)
    }
    return { problem, figures, amount }
  })
  const highest = Math.max(0, ...measured.map((entry) => entry.amount ?? 0))

  return measured
    .map(({ problem, figures, amount }) => {
      const bonus = figures.customerWait >= DAY_MINUTES ? 1 : 0
      const value = Math.min(3, valueOf(amount, highest) + bonus) as Score
      const total = value * 2 + problem.ease + problem.info + problem.safety
      return { problem, estimate: figures, value, total }
    })
    .sort(
      (a, b) =>
        Number(a.problem.info === 1) - Number(b.problem.info === 1) ||
        b.total - a.total ||
        (b.estimate.saved?.expected ?? -1) - (a.estimate.saved?.expected ?? -1),
    )
}

/** The step the finding is about. */
export function problemStep(problem: Problem): ProcessStep | null {
  const waits = problem.steps.filter(
    (step) => step.customerWaiting && step.waitMinutes >= DAY_MINUTES,
  )
  if (waits.length > 0) {
    return waits.reduce((best, step) => (step.waitMinutes > best.waitMinutes ? step : best))
  }
  // Every step of a problem has the same cases per month, so minutes x share orders the savings.
  const saving = (step: ProcessStep) => (step.activeMinutes ?? 0) * SHARES[step.kind].expected
  return problem.steps.reduce<ProcessStep | null>(
    (best, step) => (best === null || saving(step) > saving(best) ? step : best),
    null,
  )
}

const weight = (answer: HuntAnswer) => (answer.timesLastMonth ?? 1) * answer.bother

const byWeight = (hunt: HuntAnswer[]) =>
  hunt.filter((answer) => answer.isProblem).sort((a, b) => weight(b) - weight(a))

export function preselect(hunt: HuntAnswer[]): string[] {
  return byWeight(hunt)
    .slice(0, PRESELECTED)
    .map((answer) => answer.promptId)
}

export function runnersUp(
  ranked: Ranked[],
  hunt: HuntAnswer[],
): { title: string; checked: boolean }[] {
  const dug = ranked.slice(1).map(({ problem }) => ({ title: problem.title, checked: true }))
  const dugPrompts = new Set(ranked.map(({ problem }) => problem.promptId))
  const unchecked = byWeight(hunt)
    .filter((answer) => !dugPrompts.has(answer.promptId))
    .flatMap((answer) => {
      const prompt = HUNT_PROMPTS.find((entry) => entry.id === answer.promptId)
      return prompt ? [{ title: prompt.title, checked: false }] : []
    })
  return [...dug, ...unchecked].slice(0, RUNNERS_UP)
}

export function groupOf(step: ProcessStep, problem: Problem): TaskGroup {
  if (step.group) return step.group
  if (step.kind === 'decide' || step.kind === 'human' || problem.safety === 1) return 'people'
  if (problem.info === 1 || problem.ease === 1) return 'prepare'
  return 'now'
}

function reasonOf(step: ProcessStep, problem: Problem): TextKey {
  if (step.kind === 'decide' || step.kind === 'human') return `reason.${step.kind}`
  if (problem.safety === 1) return 'reason.safety'
  if (problem.info === 1) return 'reason.info'
  if (problem.ease === 1) return 'reason.ease'
  return `reason.${step.kind}`
}

export function sortedTasks(visit: Visit): Record<TaskGroup, SortedTask[]> {
  const groups: Record<TaskGroup, SortedTask[]> = { now: [], prepare: [], people: [] }
  for (const problem of visit.problems) {
    for (const step of problem.steps) {
      groups[groupOf(step, problem)].push({
        step,
        problem,
        saving: stepSaving(step, problem.casesPerMonth),
        reasonKey: reasonOf(step, problem),
      })
    }
  }
  for (const tasks of Object.values(groups)) {
    tasks.sort((a, b) => (b.saving?.expected ?? -1) - (a.saving?.expected ?? -1))
  }
  return groups
}
