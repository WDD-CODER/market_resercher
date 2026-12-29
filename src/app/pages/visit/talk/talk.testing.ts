/** A visit in the middle of the conversation, for the specs of the talk and the result. */
import { signal } from '@angular/core'
import { emptyInterview } from '@domain/interview'
import { aBusiness, aVisit } from '@domain/test-data'
import { Interview, TalkEntry, TalkResult } from '@models/interview.model'
import { Visit } from '@models/visit.model'

export function anEntry(over: Partial<TalkEntry> = {}): TalkEntry {
  return {
    id: crypto.randomUUID(),
    part: 'ask',
    question: 'מה עיכב את העבודה האחרונה?',
    kind: 'story',
    unit: '',
    choices: [],
    lens: 'late',
    from: '',
    purpose: '',
    choice: '',
    note: '',
    ...over,
  }
}

export const aTalk = (over: Partial<Interview> = {}): Interview => ({
  ...emptyInterview(),
  telling: 'נגרות',
  kind: 'נגרות',
  ...over,
})

export const aResult = (): TalkResult => ({
  leaks: [
    {
      title: 'עבודות קטנות אוכלות את המטבחים',
      proof: ['תמיד באיחור'],
      how: 'המדף נכנס באמצע המטבח.',
      sum: '6 × 6',
      worth: '36 שעות בחודש',
      sure: 'follows',
      firstStep: 'לרכז ליום אחד.',
      solution: 'habit',
    },
  ],
  notNoticed: 'חשבתם שהנגר איטי.',
  move: { what: ['יום אחד לעבודות קטנות'], build: 'לוח שבועי', stays: 'ההחלטה' },
  readyNow: { title: 'הודעה', content: 'שלום, עבודות קטנות אצלנו ביום שלישי.' },
  compare: null,
  leaveAlone: 'השיחה',
  checkFirst: 'כמה ימים',
})

export function aTalkVisit(interview: Interview | null, over: Partial<Visit> = {}): Visit {
  return aVisit({
    cursor: { stage: 'talk', prompt: 0, problem: 0, step: 0, question: '' },
    business: aBusiness({ aiConsent: true }),
    interview,
    ...over,
  })
}

/** Stands for the visit service: one visit that can be changed. */
export function visitStore(visit: Visit) {
  const current = signal(visit)
  return {
    visit: current,
    update: (change: (v: Visit) => Visit) => current.update(change),
  }
}
