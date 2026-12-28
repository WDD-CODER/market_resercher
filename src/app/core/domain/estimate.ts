import { Business, Problem, ProcessStep } from '@models/visit.model'
import { SHARES } from './shares'

export interface Range {
  cautious: number
  expected: number
}

/** Per month, unrounded. `null` means not enough is known, never zero. `customerWait` is in minutes. */
export interface Estimate {
  hours: number | null
  saved: Range | null
  money: Range | null
  atStake: number | null
  losses: number | null
  customerWait: number
}

export function stepHours(step: ProcessStep, casesPerMonth: number | null): number | null {
  if (step.activeMinutes === null || casesPerMonth === null) return null
  return (step.activeMinutes * casesPerMonth) / 60
}

export function stepSaving(step: ProcessStep, casesPerMonth: number | null): Range | null {
  const hours = stepHours(step, casesPerMonth)
  if (hours === null) return null
  const share = SHARES[step.kind]
  return { cautious: hours * share.cautious, expected: hours * share.expected }
}

export function estimate(problem: Problem, business: Business): Estimate {
  const timed = problem.steps.filter((step) => step.activeMinutes !== null)
  const known = timed.length > 0 && problem.casesPerMonth !== null
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  const savings = timed.map((step) => stepSaving(step, problem.casesPerMonth))

  const saved = known
    ? {
        cautious: sum(savings.map((saving) => saving?.cautious ?? 0)),
        expected: sum(savings.map((saving) => saving?.expected ?? 0)),
      }
    : null
  const { hourlyCost, averageSale } = business
  const losses = problem.lossesLastMonth

  return {
    hours: known ? sum(timed.map((step) => stepHours(step, problem.casesPerMonth) ?? 0)) : null,
    saved,
    money:
      saved && hourlyCost !== null
        ? { cautious: saved.cautious * hourlyCost, expected: saved.expected * hourlyCost }
        : null,
    atStake: losses !== null && averageSale !== null ? losses * averageSale : null,
    losses,
    customerWait: Math.max(
      0,
      ...problem.steps.filter((step) => step.customerWaiting).map((step) => step.waitMinutes),
    ),
  }
}
