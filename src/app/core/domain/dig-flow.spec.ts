import { Cursor, Problem } from '@models/visit.model'
import { MAX_STEPS, endOfSteps, nextQuestion, previousQuestion, withoutStep } from './dig-flow'
import { aProblem, aStep } from './test-data'

function at(question: string, step = 0, problem = 0): Cursor {
  return { stage: 'dig', prompt: 0, problem, step, question }
}

const name = (cursor: Cursor) =>
  `${cursor.stage}:${cursor.problem}:${cursor.question}:${cursor.step}`

function walk(
  move: (problem: Problem, cursor: Cursor) => Cursor,
  problem: Problem,
  from: Cursor,
  times: number,
): string[] {
  let cursor = from
  return Array.from({ length: times }, () => {
    cursor = move(problem, cursor)
    return name(cursor)
  })
}

describe('dig flow', () => {
  const two = aProblem({
    steps: [aStep({ id: 'a' }), aStep({ id: 'b', waitMinutes: 2880 })],
  })

  it('the full order for a problem with two steps', () => {
    expect(walk(nextQuestion, two, at('trigger'), 7)).toEqual([
      'dig:0:step-what:0',
      'dig:0:step-work:0',
      'dig:0:step-wait:0',
      'dig:0:step-what:1',
      'dig:0:step-work:1',
      'dig:0:step-wait:1',
      'dig:0:step-what:2',
    ])

    const end = endOfSteps(at('step-what', 2))
    expect(name(end)).toBe('dig:0:marks:2')
    expect(walk(nextQuestion, two, end, 4)).toEqual([
      'dig:0:exception:2',
      'dig:0:loss:2',
      'dig:0:cases:2',
      'dig:1:trigger:0',
    ])
  })

  it('goes back through the same order to the choice', () => {
    expect(walk(previousQuestion, two, at('cases'), 11)).toEqual([
      'dig:0:loss:0',
      'dig:0:exception:0',
      'dig:0:marks:0',
      'dig:0:step-wait:1',
      'dig:0:step-work:1',
      'dig:0:step-what:1',
      'dig:0:step-wait:0',
      'dig:0:step-work:0',
      'dig:0:step-what:0',
      'dig:0:trigger:0',
      'choose:0:trigger:0',
    ])
  })

  it('back from the first question of problem 2 opens cases of problem 1', () => {
    expect(name(previousQuestion(two, at('trigger', 0, 1)))).toBe('dig:0:cases:0')
  })

  it('reads a cursor without a question as the first one', () => {
    expect(name(nextQuestion(two, at('')))).toBe('dig:0:step-what:0')
  })

  it('goes on to the closing questions after the last possible step', () => {
    expect(name(nextQuestion(two, at('step-what', MAX_STEPS)))).toBe('dig:0:marks:20')
  })

  it('keeps the order and the waits when a step in the middle is deleted', () => {
    const problem = aProblem({
      steps: [
        aStep({ id: 'a', waitMinutes: 180 }),
        aStep({ id: 'b', waitMinutes: 1440 }),
        aStep({ id: 'c', waitMinutes: 2880, customerWaiting: true }),
      ],
    })

    const result = withoutStep(problem, at('step-what', 1))

    expect(result.problem.steps).toEqual([problem.steps[0], problem.steps[2]])
    expect(name(result.cursor)).toBe('dig:0:step-what:1')
  })

  it('deleting the only step returns to step-what', () => {
    const result = withoutStep(aProblem(), at('step-what', 0))

    expect(result.problem.steps).toEqual([])
    expect(name(result.cursor)).toBe('dig:0:step-what:0')
  })
})
