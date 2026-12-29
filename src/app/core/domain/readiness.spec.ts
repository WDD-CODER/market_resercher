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
})
