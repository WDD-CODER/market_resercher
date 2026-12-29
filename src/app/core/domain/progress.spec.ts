import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { Cursor, Stage } from '@models/visit.model'
import { progressOf } from './progress'
import { aBusiness, aProblem, aVisit } from './test-data'

const at = (stage: Stage, over: Partial<Cursor> = {}): Cursor => ({
  stage,
  prompt: 0,
  problem: 0,
  step: 0,
  question: '',
  ...over,
})

describe('progressOf', () => {
  it('with AI agreed the business page counts as the telling does', () => {
    const business = aBusiness({ aiConsent: true })
    const on = (stage: Stage) => progressOf(aVisit({ business, cursor: at(stage) }))

    expect(on('business')).toEqual({ part: 'know', now: 1, total: 4 })
    expect(on('business')).toEqual(on('talk'))
  })

  it('progress is right on each of the parts', () => {
    const visit = (cursor: Cursor) =>
      aVisit({ cursor, prompts: HUNT_PROMPTS, problems: [aProblem()] })

    expect(progressOf(visit(at('business')))).toEqual({ part: 'know', now: 1, total: 6 })
    expect(progressOf(visit(at('know', { question: '2' })))).toEqual({
      part: 'know',
      now: 3,
      total: 6,
    })
    expect(progressOf(visit(at('hunt', { prompt: 3 })))).toEqual({
      part: 'ask',
      now: 4,
      total: 10,
    })
    expect(progressOf(visit(at('choose')))).toEqual({ part: 'ask', now: 10, total: 10 })
    expect(progressOf(visit(at('dig', { question: 'numbers' })))).toEqual({
      part: 'check',
      now: 5,
      total: 6,
    })
    expect(progressOf(visit(at('finding'))).part).toBe('done')
  })

  it('the total changes when questions are added', () => {
    const prompts = [...HUNT_PROMPTS, { ...HUNT_PROMPTS[0], id: 'q11' }]

    expect(progressOf(aVisit({ cursor: at('hunt', { prompt: 9 }), prompts }))).toEqual({
      part: 'ask',
      now: 10,
      total: 11,
    })
  })

  it('a stopped visit shows where it stopped', () => {
    const visit = aVisit({
      cursor: at('finding'),
      stoppedAt: at('hunt', { prompt: 3 }),
      prompts: HUNT_PROMPTS,
    })

    expect(progressOf(visit)).toEqual({ part: 'ask', now: 4, total: 10 })
  })
})
