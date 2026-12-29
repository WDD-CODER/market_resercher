import { Finding, Problem } from '@models/visit.model'
import {
  findingAt,
  findingParts,
  keptFinding,
  openedFinding,
  rewrittenFinding,
  templateFinding,
  wordedVisit,
} from './finding'
import { rank } from './rank'
import { aBusiness, aProblem, aStep, aVisit, theWorkedExample } from './test-data'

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
      before: 'היום מישהו בעסק מטפל בשלב "בירור מחיר", וזה לוקח 10 דקות, ואחרי זה מחכים יומיים.',
      after: 'המידע מגיע אליכם בלי לחפש ובלי לשאול.',
      sources: ['lookup'],
      edited: false,
      nextMeeting: null,
    })
  })

  it('words the hours of the step when nobody waits', () => {
    const problem = aProblem({ steps: [aStep({ text: 'כתיבה', activeMinutes: 25 })] })

    expect(findingOf(problem)?.headline).toBe(
      'הצעות מחיר: "כתיבה" לוקח 12 שעות בחודש. את זה כדאי לפתור קודם.',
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

  it('the template for today is a sentence', () => {
    const step = aStep({ text: 'כתיבה', who: 'אני', activeMinutes: null })

    const before = findingOf(aProblem({ steps: [step] }))!.before

    expect(before).toBe('היום בעל העסק מטפל בשלב "כתיבה".')
    expect(before.split(' ').length).toBeGreaterThanOrEqual(5)
  })

  it('is null when the first problem has no step', () => {
    expect(findingOf(aProblem({ steps: [] }))).toBeNull()
  })
})

describe('the finding of a visit', () => {
  const visitOf = (over: Partial<Finding> = {}, ...problems: Problem[]) => {
    const visit = aVisit({ problems: problems.length ? problems : [theWorkedExample()] })
    const made = templateFinding(rank(visit.problems, visit.business))!
    return { ...visit, finding: { ...made, ...over } }
  }

  it('keeps the step Dan tapped and the meeting while the text is not his', () => {
    const visit = visitOf({ stepId: 'retype', nextMeeting: '2027-01-03T11:00' })

    const finding = rewrittenFinding(visit)!

    expect(finding.stepId).toBe('retype')
    expect(finding.before).toContain('כתיבת ההצעה')
    expect(finding.nextMeeting).toBe('2027-01-03T11:00')
  })

  it('leaves text Dan edited as it is when the visit is opened again', () => {
    const visit = visitOf({ headline: 'שלי', edited: true })

    expect(openedFinding(visit)).toEqual(visit.finding)
  })

  it('keeps his text and moves to a step that exists when his step is gone', () => {
    const visit = visitOf({ headline: 'שלי', edited: true, stepId: 'gone' })

    expect(openedFinding(visit)).toEqual(
      jasmine.objectContaining({ headline: 'שלי', edited: true, stepId: 'lookup' }),
    )
  })

  it('words a tapped step, or only moves the mark when the text is edited', () => {
    expect(findingAt(visitOf(), 'chase')?.before).toContain('שליחה ומעקב')
    expect(findingAt(visitOf({ headline: 'שלי', edited: true }), 'chase')).toEqual(
      jasmine.objectContaining({ headline: 'שלי', stepId: 'chase', sources: ['chase'] }),
    )
  })

  it('never lists the problem of the finding among the runners-up', () => {
    const other = theWorkedExample({ id: 'other', title: 'אחרת', ease: 3, info: 3 })
    const visit = visitOf({ problemId: 'problem' }, theWorkedExample(), other)

    const parts = findingParts(visit)!

    expect(parts.problem.id).toBe('problem')
    expect(parts.later.map((entry) => entry.title)).toEqual(['אחרת'])
  })
})

describe('keptFinding', () => {
  const wording = {
    headline: 'מחיר שמחכה יומיים',
    before: 'מחפשים מחיר',
    after: 'המחיר מופיע מיד',
    sources: ['lookup'],
    scores: { ease: 2, info: 2, safety: 2 } as const,
    problemTitle: 'מחירים שמחכים',
  }
  const worded = () => wordedVisit(aVisit({ problems: [theWorkedExample()] }), wording, true)
  const withInfo = (visit: ReturnType<typeof worded>, info: 1 | 2) => ({
    ...visit,
    problems: visit.problems.map((problem) => ({ ...problem, info })),
  })

  it('adds and drops what to collect first as the information score changes', () => {
    const low = withInfo(worded(), 1)
    const finding = keptFinding(low)!

    expect(finding.headline).toBe('מחיר שמחכה יומיים קודם צריך לאסוף את המידע במקום אחד.')
    expect(keptFinding(withInfo({ ...low, finding }, 2))?.headline).toBe(wording.headline)
  })

  it('takes the AI sentence for today only when it has five words', () => {
    const visit = aVisit({ problems: [theWorkedExample()] })
    const long = 'אתם מחפשים מחיר אצל הספק'

    expect(worded().finding?.before).toContain('היום')
    expect(wordedVisit(visit, { ...wording, before: long }, true).finding?.before).toBe(long)
  })

  it('drops AI wording when the facts it was written from change', () => {
    const visit = worded()
    expect(keptFinding(visit)).toEqual(visit.finding)

    const problems = visit.problems.map((problem) => ({
      ...problem,
      steps: problem.steps.map((step) =>
        step.id === 'lookup' ? { ...step, waitMinutes: 60 } : step,
      ),
    }))

    expect(keptFinding({ ...visit, problems })?.headline).not.toBe(wording.headline)
  })
})
