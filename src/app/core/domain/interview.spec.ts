import { aResult, aTalk, aTalkVisit, anEntry } from '../../pages/visit/talk/talk.testing'
import { talkHandOff, talkRequest } from './interview'

describe('interview', () => {
  it('the hand-off has the telling and every leak, and no name', () => {
    const result = aResult()
    result.leaks.push({ ...result.leaks[0], title: 'דליפה שנייה' })
    const visit = aTalkVisit(aTalk({ telling: 'בחורף אין עבודה', result }))

    const text = talkHandOff(visit, (key) => key)

    expect(text).toContain('בחורף אין עבודה')
    expect(text).toContain('דליפה שנייה')
    expect(text).not.toContain(visit.business.name)
  })

  it('a question without an answer is sent only when asked for', () => {
    const interview = aTalk({ entries: [anEntry({ question: 'לא ידוע' })] })

    expect(talkRequest(interview).said).toEqual([])
    expect(talkRequest(interview, true).said[0].answer).toBe('(they do not know)')
  })
})
