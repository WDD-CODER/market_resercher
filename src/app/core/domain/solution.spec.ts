import { needsApproval, solutionOf } from './solution'
import { aProblem, aStep } from './test-data'

describe('solutionOf', () => {
  const of = (step: Parameters<typeof aStep>[0], problem = {}) =>
    solutionOf(aStep(step), aProblem(problem))

  it('each solution rule', () => {
    // starts by itself, keeps a customer waiting, or writes into a system
    expect(of({ kind: 'chase' })).toBe('automation')
    expect(of({ kind: 'message', customerWaiting: true, waitMinutes: 1440 })).toBe('automation')
    expect(of({ kind: 'retype', tool: 'system' })).toBe('automation')
    // needs the business's own information, or more than one person does it
    expect(of({ kind: 'lookup', tool: 'system' })).toBe('assistant')
    expect(of({ kind: 'message', lookedFor: 'מחיר' })).toBe('assistant')
    const two = [aStep({ id: 'a', who: 'אני' }), aStep({ id: 'b', who: 'עובד' })]
    expect(of({ kind: 'message' }, { steps: two })).toBe('assistant')
    const supplier = [aStep({ id: 'a', who: 'אני' }), aStep({ id: 'b', who: 'ספק' })]
    expect(of({ kind: 'message' }, { steps: supplier })).toBe('prompt')
    expect(of({ kind: 'message' })).toBe('prompt')
  })

  it('gives nothing to what stays with people', () => {
    expect(of({ kind: 'human' })).toBeNull()
    expect(of({ kind: 'decide', solution: 'prompt' })).toBeNull()
    expect(of({ kind: 'retype' }, { safety: 1 })).toBeNull()
    expect(of({ kind: 'retype', group: 'people' })).toBeNull()
  })

  it('takes what Dan chose', () => {
    expect(of({ kind: 'chase', solution: 'prompt' })).toBe('prompt')
  })

  it('asks a person to approve what is sent, unless it goes to a supplier', () => {
    const approves = (kind: 'message' | 'chase' | 'retype', text: string) =>
      needsApproval(aStep({ kind, text }))

    expect(approves('message', 'תשובה ללקוח')).toBeTrue()
    expect(approves('chase', 'שליחה ומעקב')).toBeTrue()
    expect(approves('message', 'בקשת מחיר מהספק')).toBeFalse()
    expect(approves('message', 'שליחת מחיר הספק ללקוח')).toBeTrue()
    expect(approves('retype', 'כתיבה')).toBeFalse()
    expect(approves('message', 'תיאום מועד אספקה')).toBeTrue()
    expect(approves('chase', 'שליחת עדכון על אספקה')).toBeTrue()
    expect(approves('message', 'הזמנה מספקים')).toBeFalse()
  })
})
