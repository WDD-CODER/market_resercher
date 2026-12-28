import { estimate, stepSaving } from './estimate'
import { aBusiness, aProblem, aStep, theWorkedExample } from './test-data'

describe('estimate', () => {
  it('gives the hours and money of the worked example', () => {
    const result = estimate(theWorkedExample(), aBusiness())

    expect(result.hours).toBeCloseTo(21)
    expect(result.saved?.cautious).toBeCloseTo(11.5)
    expect(result.saved?.expected).toBeCloseTo(17.8)
    expect(result.money?.cautious).toBeCloseTo(1380)
    expect(result.money?.expected).toBeCloseTo(2136)
    expect(result.atStake).toBe(3600)
    expect(result.losses).toBe(2)
    expect(result.customerWait).toBe(2880)
  })

  it('has no figures without the cases per month, never NaN', () => {
    const result = estimate(theWorkedExample({ casesPerMonth: null }), aBusiness())

    expect(result.hours).toBeNull()
    expect(result.saved).toBeNull()
    expect(result.money).toBeNull()
  })

  it('has no figures when no step has minutes', () => {
    const problem = aProblem({ steps: [aStep({ activeMinutes: null })] })

    expect(estimate(problem, aBusiness()).hours).toBeNull()
  })

  it('counts the other steps when one has no minutes', () => {
    const problem = aProblem({
      steps: [aStep({ activeMinutes: null }), aStep({ activeMinutes: 20 })],
    })

    expect(estimate(problem, aBusiness()).hours).toBeCloseTo(10)
  })

  it('gives hours but no money without the hourly cost', () => {
    const result = estimate(theWorkedExample(), aBusiness({ hourlyCost: null }))

    expect(result.hours).toBeCloseTo(21)
    expect(result.money).toBeNull()
  })

  it('keeps the count of losses without the average sale', () => {
    const result = estimate(theWorkedExample(), aBusiness({ averageSale: null }))

    expect(result.atStake).toBeNull()
    expect(result.losses).toBe(2)
  })

  it('counts a wait only when the customer is waiting', () => {
    const problem = aProblem({ steps: [aStep({ waitMinutes: 2880 })] })

    expect(estimate(problem, aBusiness()).customerWait).toBe(0)
  })
})

describe('stepSaving', () => {
  it('takes the share of the step hours', () => {
    const saving = stepSaving(aStep({ kind: 'retype', activeMinutes: 25 }), 30)

    expect(saving?.cautious).toBeCloseTo(7.5)
    expect(saving?.expected).toBeCloseTo(11.25)
  })

  it('is unknown without minutes or cases', () => {
    expect(stepSaving(aStep({ activeMinutes: null }), 30)).toBeNull()
    expect(stepSaving(aStep(), null)).toBeNull()
  })
})
