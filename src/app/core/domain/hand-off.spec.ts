import { handOff } from './hand-off'
import { aProblem, aStep, aVisit, theWorkedExample } from './test-data'

describe('handOff', () => {
  const problem = theWorkedExample({
    trigger: 'לקוח שולח הודעה',
    exception: 'מתקשרים לספק',
    exceptionsLastMonth: 3,
  })
  problem.steps[1] = { ...problem.steps[1], tool: 'phone', lookedFor: 'מחיר מזגן' }
  problem.steps[2] = { ...problem.steps[2], tool: 'excel', decision: 'לפי גודל החדר' }

  it('lists the process, inputs, outputs, tools, decisions, exceptions and privacy', () => {
    const text = handOff(aVisit({ problems: [problem] }))

    for (const part of [
      'התהליך',
      'בירור מחיר',
      'קלט',
      'לקוח שולח הודעה',
      'מחיר מזגן',
      'פלט',
      'כלים',
      'טלפון, אקסל',
      'החלטות',
      'לפי גודל החדר',
      'חריגים',
      'מתקשרים לספק',
      'פרטיות',
    ]) {
      expect(text).toContain(part)
    }
  })

  it('leaves out the contact name and phone', () => {
    const visit = aVisit({ problems: [problem] })
    const text = handOff(visit)

    expect(text).not.toContain(visit.business.contact)
    expect(text).not.toContain(visit.business.phone)
  })

  it('says that a step stays with people instead of no solution', () => {
    const text = handOff(aVisit({ problems: [aProblem({ safety: 1 })] }))

    expect(text).toContain('## סוג הפתרון\n- נשאר אצל אנשים')
  })

  it('describes the problem of the finding', () => {
    const chosen = aProblem({ id: 'chosen', title: 'הנבחרת', steps: [aStep()] })
    const visit = aVisit({
      problems: [problem, chosen],
      finding: {
        problemId: 'chosen',
        stepId: 'step',
        headline: '',
        before: '',
        after: '',
        sources: [],
        edited: true,
        nextMeeting: null,
      },
    })

    expect(handOff(visit)).toContain('הנבחרת')
    expect(handOff(visit)).not.toContain('בירור מחיר')
  })

  it('holds what was answered on the two problem questions', () => {
    const probes = ['מאיפה המחיר?', 'מי מחליט?'].map((question, at) => ({
      question,
      choices: [],
      choice: '',
      note: at ? 'המנהלת' : 'מהמחסן',
    }))
    const text = handOff(aVisit({ problems: [aProblem({ probes })] }))

    expect(text).toContain('מאיפה המחיר? מהמחסן')
    expect(text).toContain('מי מחליט? המנהלת')
  })

  it('the hand-off holds hours and no name', () => {
    const visit = aVisit({ problems: [theWorkedExample({ owner: 'me', access: 'outside' })] })
    const text = handOff(visit)

    for (const part of [
      'מקרים בחודש: 30',
      'שעות בחודש: 21',
      '## סוג הפתרון\n- אוטומציה מלאה',
      'הגישה: דרך גורם מבחוץ',
      'אחראי: בעל העסק',
    ]) {
      expect(text).toContain(part)
    }
    for (const secret of [visit.business.name, visit.business.contact, visit.business.phone]) {
      expect(text).not.toContain(secret)
    }
  })

  it('is empty without problems', () => {
    expect(handOff(aVisit())).toBe('')
  })
})
