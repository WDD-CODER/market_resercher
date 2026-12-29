import { SHARES } from './shares'

describe('SHARES', () => {
  it('matches the table of the design', () => {
    expect(SHARES).toEqual({
      retype: { cautious: 0.6, expected: 0.9 },
      chase: { cautious: 0.6, expected: 0.9 },
      message: { cautious: 0.5, expected: 0.8 },
      schedule: { cautious: 0.5, expected: 0.8 },
      lookup: { cautious: 0.4, expected: 0.7 },
      decide: { cautious: 0, expected: 0.2 },
      human: { cautious: 0, expected: 0 },
    })
  })
})
