/** The next ninety days in three stages, without dates. Each task appears once. */
import { TextKey } from '@content/he'
import { Solution, Visit } from '@models/visit.model'
import { text } from './format'
import { SortedTask, sortedTasks } from './rank'
import { needsApproval, solutionOf } from './solution'

const PER_STAGE = 2

export interface RoadmapTask {
  id: string
  name: string
  solution: Solution | null
  approve: boolean
  /** What must be ready before; only for what is not in the first stage. */
  before: TextKey | null
}

export interface Roadmap {
  stages: [RoadmapTask[], RoadmapTask[], RoadmapTask[]]
  later: RoadmapTask[]
}

/** The text of a step, with the name of its problem when two steps of the visit read the same. */
export function taskName({ step, problem }: SortedTask, visit: Visit): string {
  const same = visit.problems.flatMap((entry) => entry.steps).filter((s) => s.text === step.text)
  return same.length > 1
    ? text.t('tasks.named', { step: step.text, title: problem.title })
    : step.text
}

const idOf = ({ step, problem }: SortedTask) => `${problem.id}/${step.id}`

function beforeOf(task: SortedTask, prepare: boolean): TextKey {
  if (!prepare) return 'roadmap.before.access'
  return task.problem.info === 1 ? 'roadmap.before.info' : 'roadmap.before.order'
}

export function roadmapOf(visit: Visit): Roadmap {
  const { now, prepare, people } = sortedTasks(visit)
  const open = [...now, ...prepare]
  const used = new Set<string>()
  const solution = (task: SortedTask) => solutionOf(task.step, task.problem)

  const entry = (task: SortedTask, first: boolean): RoadmapTask => ({
    id: idOf(task),
    name: taskName(task, visit),
    solution: solution(task),
    approve: needsApproval(task.step),
    before: first ? null : beforeOf(task, prepare.includes(task)),
  })
  const take = (from: SortedTask[], first = false) => {
    const picked = from.filter((task) => !used.has(idOf(task))).slice(0, PER_STAGE)
    picked.forEach((task) => used.add(idOf(task)))
    return picked.map((task) => entry(task, first))
  }

  // The finding's own step opens the first stage; with every task left to people there is none.
  const { finding } = visit
  const main = open.length
    ? [...open, ...people].find(
        (task) => task.problem.id === finding?.problemId && task.step.id === finding.stepId,
      )
    : undefined
  if (main) used.add(idOf(main))

  const first = take(
    now.filter((task) => solution(task) !== 'automation'),
    true,
  )
  const second = take([...prepare, ...now.filter((task) => solution(task) === 'assistant')])
  const third = take(open.filter((task) => solution(task) === 'automation'))

  return {
    stages: [[...(main ? [entry(main, true)] : []), ...first], second, third],
    later: open.filter((task) => !used.has(idOf(task))).map((task) => entry(task, false)),
  }
}
