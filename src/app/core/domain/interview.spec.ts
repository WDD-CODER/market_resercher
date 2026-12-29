import { aResult, aTalk, aTalkVisit, anEntry } from '../../pages/visit/talk/talk.testing'
import { talkHandOff } from './interview'

describe('talkHandOff', () => {
  it('holds the telling and every leak, and no names', () => {
    const result = aResult()
    result.leaks.push({ ...result.leaks[0], title: 'דליפה שנייה' })
    result.leaks.push({ ...result.leaks[0], title: 'דליפה שלישית' })
    const visit = aTalkVisit(aTalk({ telling: 'בחורף אין עבודה', entries: [anEntry()], result }))

    const copied = talkHandOff(visit, (key) => key)

    for (const part of ['בחורף אין עבודה', 'דליפה שנייה', 'דליפה שלישית']) {
      expect(copied).toContain(part)
    }
    const { name, contact, phone } = visit.business
    for (const secret of [name, contact, phone].filter(Boolean)) {
      expect(copied).not.toContain(secret)
    }
  })
})
