import { formatHours, formatMoney, formatWait } from './format'

describe('format', () => {
  it('rounds hours to the nearest half', () => {
    expect(formatHours(17.8)).toBe('18')
    expect(formatHours(11.5)).toBe('11.5')
    expect(formatHours(2.25)).toBe('2.5')
  })

  it('rounds money to the nearest 50 with a thousands comma', () => {
    expect(formatMoney(1380)).toBe('1,400')
    expect(formatMoney(2136)).toBe('2,150')
    expect(formatMoney(3600)).toBe('3,600')
  })

  it('words a wait in hours or days', () => {
    expect(formatWait(60)).toBe('שעה')
    expect(formatWait(180)).toBe('3 שעות')
    expect(formatWait(1440)).toBe('יום')
    expect(formatWait(2880)).toBe('יומיים')
    expect(formatWait(5760)).toBe('4 ימים')
  })
})
