import { bareRange, formatHours, formatMoney, formatWait, hoursRange, moneyRange } from './format'

describe('format', () => {
  it('6.45 shows as 6 and 1297 as 1290', () => {
    expect(formatHours(6.45)).toBe('6')
    expect(formatMoney(1297)).toBe('1,290')
  })

  it('rounds hours down, to a half under 10 and to a whole hour from 10', () => {
    expect(formatHours(7.55)).toBe('7.5')
    expect(formatHours(9.9)).toBe('9.5')
    expect(formatHours(17.8)).toBe('17')
    expect(formatHours(0.5)).toBe('0.5')
  })

  it('words less than half an hour, and keeps a true zero', () => {
    expect(formatHours(0.4)).toBe('פחות מחצי שעה')
    expect(formatHours(0)).toBe('0')
  })

  it('words a range that starts under half an hour', () => {
    expect(hoursRange({ cautious: 0.2, expected: 0.4 })).toBe('פחות מחצי שעה')
    expect(hoursRange({ cautious: 0.2, expected: 1.2 })).toBe('עד 1 שעות')
    expect(hoursRange({ cautious: 6.45, expected: 12.9 }, true)).toBe('6 עד 12 שעות בחודש')
  })

  it('says equal ends of a range once', () => {
    expect(hoursRange({ cautious: 0.6, expected: 0.975 }, true)).toBe('0.5 שעות בחודש')
    expect(bareRange({ cautious: 0.6, expected: 0.975 })).toBe('0.5')
    expect(moneyRange({ cautious: 100, expected: 105 })).toBe('100 שקלים')
  })

  it('words a wait in hours or days', () => {
    expect(formatWait(60)).toBe('שעה')
    expect(formatWait(180)).toBe('3 שעות')
    expect(formatWait(1440)).toBe('יום')
    expect(formatWait(2880)).toBe('יומיים')
    expect(formatWait(5760)).toBe('4 ימים')
  })
})
