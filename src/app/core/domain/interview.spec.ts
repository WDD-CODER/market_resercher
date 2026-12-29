import { aBusiness } from '@domain/test-data'
import { aResult, aTalk, aTalkVisit, anEntry } from '../../pages/visit/talk/talk.testing'
import { talkHandOff } from './interview'

describe('talkHandOff', () => {
  it('has the telling, every leak and the answers, without names', () => {
    const [leak] = aResult().leaks
    const leaks = ['ראשונה', 'שנייה', 'שלישית'].map((title) => ({ ...leak, title }))
    const interview = aTalk({
      telling: 'בחורף אין עבודה',
      entries: [anEntry({ question: 'מה עיכב?', note: 'הספק' })],
      result: { ...aResult(), leaks },
    })
    const business = aBusiness({ name: 'שם העסק', contact: 'שם האיש', phone: '0500000000' })

    const text = talkHandOff(aTalkVisit(interview, { business }), (key) => key)

    for (const part of ['בחורף אין עבודה', 'ראשונה', 'שנייה', 'שלישית', 'מה עיכב?', 'הספק']) {
      expect(text).toContain(part)
    }
    for (const secret of [business.name, business.contact, business.phone]) {
      expect(text).not.toContain(secret)
    }
  })
})
