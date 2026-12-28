import { templateFinding } from './finding'
import { rank } from './rank'
import { aBusiness, aProblem, aStep, theWorkedExample } from './test-data'

const findingOf = (...problems: ReturnType<typeof aProblem>[]) =>
  templateFinding(rank(problems, aBusiness()))

describe('templateFinding', () => {
  it('is null without problems', () => {
    expect(templateFinding([])).toBeNull()
  })

  it('words a customer who waits a day or more', () => {
    expect(findingOf(theWorkedExample())).toEqual({
      problemId: 'problem',
      stepId: 'lookup',
      headline: 'הצעות מחיר: אחרי "בירור מחיר" הלקוח מחכה יומיים. את זה כדאי לפתור קודם.',
      before: 'בירור מחיר',
      after: 'המידע מגיע אליכם בלי לחפש ובלי לשאול.',
      sources: ['lookup'],
      edited: false,
      nextMeeting: null,
    })
  })

  it('words the hours of the step when nobody waits', () => {
    const problem = aProblem({ steps: [aStep({ text: 'כתיבה', activeMinutes: 25 })] })

    expect(findingOf(problem)?.headline).toBe(
      'הצעות מחיר: "כתיבה" לוקח 12.5 שעות בחודש. את זה כדאי לפתור קודם.',
    )
  })

  it('words where to start without numbers', () => {
    for (const activeMinutes of [null, 0]) {
      const problem = aProblem({ steps: [aStep({ text: 'כתיבה', activeMinutes })] })

      expect(findingOf(problem)?.headline).toBe('הצעות מחיר: כדאי להתחיל מהשלב "כתיבה".')
    }
  })

  it('says what to collect first when every problem has info 1', () => {
    const problem = aProblem({ info: 1 })

    expect(findingOf(problem)?.headline).toContain('קודם צריך לאסוף את המידע במקום אחד.')
    expect(findingOf(problem, aProblem())?.headline).not.toContain('קודם צריך לאסוף')
  })

  it('is null when the first problem has no step', () => {
    expect(findingOf(aProblem({ steps: [] }))).toBeNull()
  })
})
