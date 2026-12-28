import { TextKey } from '@content/he'
import { Problem, ProcessStep, Visit } from '@models/visit.model'
import { formatWait, text } from './format'
import { rank } from './rank'

function section(heading: TextKey, lines: string[]): string {
  const body = lines.length > 0 ? lines : [text.t('handOff.none')]
  return [`## ${text.t(heading)}`, ...body.map((line) => `- ${line}`)].join('\n')
}

function stepLine(step: ProcessStep): string {
  const parts = [step.text]
  if (step.who) parts.push(step.who)
  if (step.tool) parts.push(text.t(`tool.${step.tool}`))
  parts.push(text.t(`reason.${step.kind}`))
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
  const inputs = [trigger, ...steps.map((step) => step.lookedFor)].filter(Boolean)
  const exceptions = exception ? [exception] : []
  if (exceptionsLastMonth !== null) {
    exceptions.push(text.t('handOff.exceptionCount', { n: exceptionsLastMonth }))
  }

  return [
    [
      `# ${text.t('handOff.title', { title: problem.title })}`,
      text.t('handOff.business', { kind: visit.business.kind || text.t('handOff.none') }),
    ].join('\n'),
    section('handOff.process', steps.map(stepLine)),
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
    section('handOff.privacy', [text.t('handOff.privacyNote')]),
  ].join('\n\n')
}
