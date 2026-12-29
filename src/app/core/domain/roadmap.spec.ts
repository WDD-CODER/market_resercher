import { Problem } from '@models/visit.model'
import { templateFinding } from './finding'
import { rank } from './rank'
import { roadmapOf } from './roadmap'
import { aProblem, aStep, aVisit } from './test-data'

describe('roadmapOf', () => {
  const visitOf = (problem: Problem) => {
    const visit = aVisit({ problems: [problem] })
    return { ...visit, finding: templateFinding(rank(visit.problems, visit.business)) }
  }

  it('the roadmap places each task once', () => {
    const steps = [
      ...[1, 2, 3, 4].map((n) => aStep({ id: `r${n}`, text: `הקלדה ${n}` })),
      ...[1, 2, 3].map((n) => aStep({ id: `l${n}`, text: `חיפוש ${n}`, kind: 'lookup' })),
      ...[1, 2, 3].map((n) => aStep({ id: `c${n}`, text: `מעקב ${n}`, kind: 'chase' })),
    ]
    const { stages, later } = roadmapOf(visitOf(aProblem({ steps })))
    const ids = [...stages.flat(), ...later].map((task) => task.id)

    expect(ids.length).toBe(steps.length)
    expect(new Set(ids).size).toBe(steps.length)
    expect(stages.map((stage) => stage.length)).toEqual([3, 2, 2])
    expect(stages[2].every((task) => task.solution === 'automation' && task.approve)).toBeTrue()
    expect(stages[1].every((task) => !!task.before)).toBeTrue()
  })

  it('an empty stage', () => {
    const { stages, later } = roadmapOf(visitOf(aProblem()))

    expect(stages.map((stage) => stage.length)).toEqual([1, 0, 0])
    expect(later).toEqual([])
  })

  it('invents no task when every task stays with people', () => {
    const problem = aProblem({ steps: [aStep({ kind: 'human' })] })

    expect(roadmapOf(visitOf(problem)).stages).toEqual([[], [], []])
  })
})
