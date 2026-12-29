import { Fact } from '@models/visit.model'
import { readinessOf } from './readiness'
import { aProblem, aVisit } from './test-data'

describe('readinessOf', () => {
  const told = (summary: string, unknown = false) => {
    const fact: Fact = { id: 'risk', answer: summary, unknown, summary, confirmed: true }
    return readinessOf(aVisit({ problems: [aProblem()], profile: { facts: [fact], gaps: [] } }))
  }

  it('unknown readiness never blocks', () => {
    expect(readinessOf(aVisit({ problems: [aProblem()] }))).toEqual({
      information: 'ready.info2',
      access: 'ready.unknown',
      sensitive: 'ready.unknown',
      owner: 'ready.unknown',
    })
    expect(readinessOf(aVisit())).toBeNull()
  })

  it('reads the score and the two helpers', () => {
    const problem = aProblem({ info: 3, access: 'outside', owner: 'me' })

    expect(readinessOf(aVisit({ problems: [problem] }))).toEqual(
      jasmine.objectContaining({
        information: 'ready.info3',
        access: 'ready.outside',
        owner: 'ready.me',
      }),
    )
  })

  it('reads sensitive data from the sixth subject', () => {
    expect(told('יש פרטים של לקוחות ותשלומים')?.sensitive).toBe('ready.sensitive')
    expect(told('אין מידע רגיש')?.sensitive).toBe('ready.notSensitive')
    expect(told('תלויים בספק אחד')?.sensitive).toBe('ready.unknown')
    expect(told('', true)?.sensitive).toBe('ready.unknown')
  })

  it('takes a denial only when it is about the sensitive information', () => {
    const of = (words: string) => told(words)?.sensitive

    expect(of('אין לנו גיבוי ויש פרטים רגישים של לקוחות')).toBe('ready.sensitive')
    expect(of('תלויים בספק אחד ואין תחליף ויש גם מידע רגיש')).toBe('ready.sensitive')
    expect(of('לא שומרים מידע רגיש')).toBe('ready.notSensitive')
    expect(of('המידע לא רגיש')).toBe('ready.notSensitive')
    expect(of('מידע רגיש אין לנו')).toBe('ready.notSensitive')
    expect(of('אין מידע רגיש אבל יש פרטי אשראי')).toBe('ready.sensitive')
    expect(of('אין אצלנו פרטי אשראי')).toBe('ready.unknown')
  })
})
