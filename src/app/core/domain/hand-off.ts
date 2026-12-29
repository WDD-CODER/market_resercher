import { HE, TextKey } from '@content/he'
import { Problem, ProcessStep, Visit } from '@models/visit.model'
import { estimate } from './estimate'
import { formatHours, formatWait, text } from './format'
import { probeAnswer } from './probes'
import { problemStep, rank } from './rank'
import { readinessLines, readinessOf } from './readiness'
import { solutionOf, withApproval } from './solution'

function section(heading: TextKey, lines: string[]): string {
  const body = lines.length > 0 ? lines : [text.t('handOff.none')]
  return [`## ${text.t(heading)}`, ...body.map((line) => `- ${line}`)].join('\n')
}

function stepLine(step: ProcessStep, problem: Problem): string {
  const parts = [step.text]
  if (step.who) parts.push(step.who)
  if (step.tool) parts.push(text.t(`tool.${step.tool}`))
  parts.push(withApproval(text.t(`reason.${step.kind}`), step))
  const solution = solutionOf(step, problem)
  if (solution) parts.push(text.t(`solution.${solution}`))
  if (step.activeMinutes !== null) parts.push(text.t('path.minutes', { n: step.activeMinutes }))
  if (step.waitMinutes >= 60) {
    parts.push(text.t('path.waiting', { wait: formatWait(step.waitMinutes) }))
  }
  return parts.join(' | ')
}

/** The problem of the finding, or the first ranked one while there is no finding. */
function chosenProblem(visit: Visit): Problem | undefined {
  return (
    visit.problems.find((problem) => problem.id === visit.finding?.problemId) ??
    rank(visit.problems, visit.business).at(0)?.problem
  )
}

/** Plain text for building the agent. The business name, contact name and phone are never part of it. */
export function handOff(visit: Visit): string {
  const problem = chosenProblem(visit)
  if (!problem) return ''

  const { steps, trigger, exception, exceptionsLastMonth } = problem
  const tools = new Set(steps.flatMap((step) => (step.tool ? [text.t(`tool.${step.tool}`)] : [])))
  // The fixed questions have their own places; the answer about exceptions is in `exception`.
  const fixed: string[] = [HE['dig.exception'], HE['dig.lookedForWhat']]
  const probes = (problem.probes ?? []).filter((probe) => probeAnswer(probe))
  const searched = probes.filter((probe) => probe.question === HE['dig.lookedForWhat'])
  const asked = probes
    .filter((probe) => !fixed.includes(probe.question))
    .map((probe) => `${probe.question} ${probeAnswer(probe)}`)
  const inputs = [
    trigger,
    ...steps.map((step) => step.lookedFor),
    ...searched.map(probeAnswer),
  ].filter(Boolean)
  const exceptions = exception ? [exception] : []
  if (exceptionsLastMonth !== null) {
    exceptions.push(text.t('handOff.exceptionCount', { n: exceptionsLastMonth }))
  }

  const { casesPerMonth } = problem
  const { hours } = estimate(problem, visit.business)
  const ready = readinessOf(visit, problem)
  const volume = [
    ...(casesPerMonth === null ? [] : [text.t('handOff.cases', { n: casesPerMonth })]),
    ...(hours === null ? [] : [text.t('handOff.hours', { n: formatHours(hours) })]),
  ]
  const main = steps.find((step) => step.id === visit.finding?.stepId) ?? problemStep(problem)
  const solution = main ? solutionOf(main, problem) : null

  return [
    [
      `# ${text.t('handOff.title', { title: problem.title })}`,
      text.t('handOff.business', { kind: visit.business.kind || text.t('handOff.none') }),
    ].join('\n'),
    section('handOff.volume', volume),
    section(
      'handOff.solution',
      main ? [text.t(solution ? `solution.${solution}` : 'group.people')] : [],
    ),
    section('handOff.readiness', ready ? readinessLines(ready) : []),
    section(
      'handOff.process',
      steps.map((step) => stepLine(step, problem)),
    ),
    section('handOff.inputs', inputs),
    section(
      'handOff.outputs',
      steps.slice(-1).map((step) => step.text),
    ),
    section('handOff.tools', tools.size > 0 ? [[...tools].join(', ')] : []),
    section(
      'handOff.decisions',
      steps.filter((step) => step.decision).map((step) => `${step.text}: ${step.decision}`),
    ),
    section('handOff.exceptions', exceptions),
    ...(asked.length > 0 ? [section('handOff.probes', asked)] : []),
    section('handOff.privacy', [text.t('handOff.privacyNote')]),
  ].join('\n\n')
}
