import { groupOf, preselect, problemStep, rank, runnersUp, sortedTasks } from './rank'
import { aBusiness, anAnswer, aProblem, aStep, aVisit, theWorkedExample } from './test-data'

const withMinutes = (id: string, activeMinutes: number, over = {}) =>
  aProblem({ id, steps: [aStep({ activeMinutes })], ...over })

describe('rank', () => {
  it('scores value against the highest money in the visit', () => {
    const ranked = rank(
      [withMinutes('small', 10), withMinutes('middle', 50), withMinutes('large', 100)],
      aBusiness(),
    )

    expect(ranked.map((r) => [r.problem.id, r.value, r.total])).toEqual([
      ['large', 3, 12],
      ['middle', 2, 10],
      ['small', 1, 8],
    ])
  })

  it('compares hours when the hourly cost or the average sale is missing', () => {
    const problems = [withMinutes('few', 10, { lossesLastMonth: 9 }), withMinutes('many', 100)]

    for (const business of [aBusiness({ hourlyCost: null }), aBusiness({ averageSale: null })]) {
      expect(rank(problems, business).map((r) => r.value)).toEqual([3, 1])
    }
  })

  it('gives value 1 to each when everything is zero', () => {
    const ranked = rank([withMinutes('a', 0), withMinutes('b', 0)], aBusiness())

    expect(ranked.map((r) => r.value)).toEqual([1, 1])
  })

  it('gives value 1 to each when nothing is known', () => {
    const unknown = { casesPerMonth: null }
    const ranked = rank([withMinutes('a', 10, unknown), withMinutes('b', 90, unknown)], aBusiness())

    expect(ranked.map((r) => r.value)).toEqual([1, 1])
  })

  it('raises value for a day of customer wait, up to 3', () => {
    const waiting = { waitMinutes: 1440, customerWaiting: true }
    const large = aProblem({ id: 'large', steps: [aStep({ activeMinutes: 100, ...waiting })] })
    const small = aProblem({ id: 'small', steps: [aStep({ activeMinutes: 1, ...waiting })] })

    expect(rank([small, large], aBusiness()).map((r) => r.value)).toEqual([3, 2])
  })

  it('never ranks info 1 first when another problem has 2', () => {
    const ranked = rank(
      [withMinutes('unrecorded', 100, { info: 1, ease: 3, safety: 3 }), withMinutes('ready', 1)],
      aBusiness(),
    )

    expect(ranked.map((r) => r.problem.id)).toEqual(['ready', 'unrecorded'])
  })

  it('breaks an equal total by expected hours, then by the chosen order', () => {
    const problems = [withMinutes('first', 90), withMinutes('more', 100), withMinutes('same', 90)]

    expect(rank(problems, aBusiness()).map((r) => r.problem.id)).toEqual(['more', 'first', 'same'])
  })
})

describe('problemStep', () => {
  it('is the lookup step of the worked example', () => {
    expect(problemStep(theWorkedExample())?.id).toBe('lookup')
  })

  it('is the largest expected saving when no customer waits a day', () => {
    const problem = aProblem({
      steps: [aStep({ id: 'a', activeMinutes: 5 }), aStep({ id: 'b', activeMinutes: 20 })],
    })

    expect(problemStep(problem)?.id).toBe('b')
  })

  it('falls back to the first step, and to null without steps', () => {
    const problem = aProblem({
      steps: [aStep({ id: 'a', activeMinutes: null }), aStep({ id: 'b', activeMinutes: null })],
    })

    expect(problemStep(problem)?.id).toBe('a')
    expect(problemStep(aProblem({ steps: [] }))).toBeNull()
  })
})

describe('preselect', () => {
  it('takes up to three problems by times times bother, an unknown count as 1', () => {
    const hunt = [
      anAnswer({ promptId: 'a', timesLastMonth: 2, bother: 1 }),
      anAnswer({ promptId: 'b', timesLastMonth: null, bother: 3 }),
      anAnswer({ promptId: 'c', timesLastMonth: 9, bother: 3, isProblem: false }),
      anAnswer({ promptId: 'd', timesLastMonth: 5, bother: 2 }),
      anAnswer({ promptId: 'e', timesLastMonth: 1, bother: 1 }),
    ]

    expect(preselect(hunt)).toEqual(['d', 'b', 'a'])
  })
})

describe('runnersUp', () => {
  const problems = [
    withMinutes('first', 100, { title: 'ראשונה', promptId: 'lost-quote' }),
    withMinutes('second', 1, { title: 'שנייה', promptId: 'slow-reply' }),
  ]
  const hunt = [
    anAnswer({ promptId: 'slow-reply', timesLastMonth: 9, bother: 3 }),
    anAnswer({ promptId: 'unpaid', timesLastMonth: 1 }),
    anAnswer({ promptId: 'double-typing', timesLastMonth: 4 }),
  ]

  it('lists the other dug problems, then unchecked hunt problems, two in all', () => {
    // The titles come from the visit's own questions.
    const prompts = [{ id: 'double-typing', title: 'הקלדה כפולה', question: '', choices: [] }]

    expect(runnersUp(rank(problems, aBusiness()), hunt, prompts)).toEqual([
      { title: 'שנייה', checked: true },
      { title: 'הקלדה כפולה', checked: false },
    ])
  })
})

describe('groupOf', () => {
  const problem = aProblem()

  it('keeps a decide step with people even when it takes the most time', () => {
    const step = aStep({ kind: 'decide', activeMinutes: 600 })

    expect(groupOf(step, aProblem({ steps: [step, aStep()] }))).toBe('people')
    expect(groupOf(aStep({ kind: 'human' }), problem)).toBe('people')
  })

  it('moves every step of a safety 1 problem to people', () => {
    expect(groupOf(aStep(), aProblem({ safety: 1 }))).toBe('people')
  })

  it('prepares first when info or ease is 1', () => {
    expect(groupOf(aStep(), aProblem({ info: 1 }))).toBe('prepare')
    expect(groupOf(aStep(), aProblem({ ease: 1 }))).toBe('prepare')
    expect(groupOf(aStep(), problem)).toBe('now')
  })

  it("lets Dan's own group win over the rule", () => {
    expect(groupOf(aStep({ kind: 'decide', group: 'now' }), problem)).toBe('now')
  })
})

describe('sortedTasks', () => {
  it('groups the steps of all problems with a reason, the largest saving first', () => {
    const visit = aVisit({
      problems: [
        aProblem({
          steps: [
            aStep({ id: 'unknown', activeMinutes: null }),
            aStep({ id: 'small', kind: 'chase', activeMinutes: 1 }),
            aStep({ id: 'large', kind: 'lookup', activeMinutes: 30 }),
            aStep({ id: 'decide', kind: 'decide' }),
          ],
        }),
        aProblem({ info: 1, steps: [aStep({ id: 'unrecorded' })] }),
      ],
    })

    const tasks = sortedTasks(visit)

    expect(tasks.now.map((t) => [t.step.id, t.reasonKey])).toEqual([
      ['large', 'reason.lookup'],
      ['small', 'reason.chase'],
      ['unknown', 'reason.retype'],
    ])
    expect(tasks.prepare.map((t) => [t.step.id, t.reasonKey])).toEqual([
      ['unrecorded', 'reason.info'],
    ])
    expect(tasks.people.map((t) => [t.step.id, t.reasonKey])).toEqual([['decide', 'reason.decide']])
    expect(tasks.now[2].saving).toBeNull()
  })
})
