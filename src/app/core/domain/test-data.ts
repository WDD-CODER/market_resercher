/** Builders for the specs of this folder; the numbers of the worked example live here. */
import { Business, HuntAnswer, Problem, ProcessStep, Visit } from '@models/visit.model'

export function aStep(over: Partial<ProcessStep> = {}): ProcessStep {
  return {
    id: 'step',
    text: 'שלב',
    who: '',
    tool: null,
    kind: 'retype',
    activeMinutes: 10,
    waitMinutes: 0,
    customerWaiting: false,
    lookedFor: '',
    typedTwice: false,
    decision: '',
    group: null,
    ...over,
  }
}

export function aProblem(over: Partial<Problem> = {}): Problem {
  return {
    id: 'problem',
    promptId: 'lost-quote',
    title: 'הצעות מחיר',
    trigger: '',
    steps: [aStep()],
    exception: '',
    exceptionsLastMonth: null,
    lossesLastMonth: null,
    casesPerMonth: 30,
    ease: 2,
    info: 2,
    safety: 2,
    ...over,
  }
}

export function aBusiness(over: Partial<Business> = {}): Business {
  return {
    name: 'מזגני הצפון',
    contact: 'ישראל ישראלי',
    phone: '050-0000000',
    kind: 'התקנת מזגנים',
    people: 4,
    tools: [],
    averageSale: 1800,
    hourlyCost: 120,
    aiConsent: false,
    ...over,
  }
}

export function anAnswer(over: Partial<HuntAnswer> = {}): HuntAnswer {
  return {
    promptId: 'lost-quote',
    isProblem: true,
    choice: '',
    note: '',
    timesLastMonth: 1,
    bother: 1,
    ...over,
  }
}

export function aVisit(over: Partial<Visit> = {}): Visit {
  return {
    id: 'visit',
    revision: 1,
    createdAt: '',
    updatedAt: '',
    lang: 'he',
    cursor: { stage: 'review', prompt: 0, problem: 0, step: 0, question: '' },
    business: aBusiness(),
    profile: null,
    prompts: [],
    hunt: [],
    problems: [],
    finding: null,
    ...over,
  }
}

export function theWorkedExample(over: Partial<Problem> = {}): Problem {
  return aProblem({
    lossesLastMonth: 2,
    steps: [
      aStep({ id: 'message', text: 'הלקוח פונה', kind: 'message', activeMinutes: 2 }),
      aStep({
        id: 'lookup',
        text: 'בירור מחיר',
        kind: 'lookup',
        activeMinutes: 10,
        waitMinutes: 2880,
        customerWaiting: true,
      }),
      aStep({ id: 'retype', text: 'כתיבת ההצעה', kind: 'retype', activeMinutes: 25 }),
      aStep({ id: 'chase', text: 'שליחה ומעקב', kind: 'chase', activeMinutes: 5 }),
    ],
    ...over,
  })
}
