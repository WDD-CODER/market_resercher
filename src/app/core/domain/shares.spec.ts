import { SHARES } from './shares'

describe('SHARES', () => {
  it('matches the table of the design', () => {
    expect(SHARES).toEqual({
      retype: { cautious: 0.4, expected: 0.65 },
      chase: { cautious: 0.4, expected: 0.65 },
      message: { cautious: 0.3, expected: 0.5 },
      schedule: { cautious: 0.4, expected: 0.65 },
      lookup: { cautious: 0.25, expected: 0.45 },
      decide: { cautious: 0, expected: 0.1 },
      human: { cautious: 0, expected: 0 },
    })
  })
})
