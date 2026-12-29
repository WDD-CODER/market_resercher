import { Cursor } from '@models/visit.model'
import { DIG_SCREENS, digScreen, isChecked, nextScreen, previousScreen } from './dig-flow'
import { aProblem } from './test-data'

function at(question: string, problem = 0): Cursor {
  return { stage: 'dig', prompt: 0, problem, step: 0, question }
}

describe('dig flow', () => {
  it('six screens forward and back', () => {
    const problem = aProblem()
    const forward = ['tell']
    let cursor = at('tell')
    for (let next = nextScreen(problem, cursor); next; next = nextScreen(problem, cursor)) {
      cursor = next
      forward.push(cursor.question)
    }

    expect(forward).toEqual([...DIG_SCREENS])
    expect(forward.length).toBe(6)

    const back: string[] = []
    while (cursor.stage === 'dig') {
      cursor = previousScreen(problem, cursor)
      back.push(`${cursor.stage}:${cursor.question}`)
    }
    expect(back).toEqual([
      'dig:numbers',
      'dig:probe-2',
      'dig:probe-1',
      'dig:steps',
      'dig:tell',
      'choose:tell',
    ])
  })

  it('an old deep check opens on the steps', () => {
    for (const question of ['trigger', 'step-what', 'step-wait', 'marks', 'loss', 'cases']) {
      expect(digScreen(aProblem(), at(question))).toBe('steps')
      expect(digScreen(aProblem({ steps: [] }), at(question))).toBe('tell')
    }
    expect(digScreen(aProblem(), at(''))).toBe('tell')
  })

  it('does not count an old problem without steps as checked', () => {
    const finding = {
      problemId: 'a',
      stepId: 'step',
      headline: '',
      before: '',
      after: '',
      sources: [],
      edited: false,
      nextMeeting: null,
    }

    expect(isChecked(aProblem(), finding)).toBeTrue()
    expect(isChecked(aProblem({ steps: [] }), finding)).toBeFalse()
  })

  it('counts a problem as checked once its last screen was left', () => {
    expect(isChecked(aProblem({ told: '' }), null)).toBeFalse()
    expect(isChecked(aProblem({ told: '', owner: 'me', access: 'unknown' }), null)).toBeTrue()
  })
})
