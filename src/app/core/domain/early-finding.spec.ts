import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { earlyTemplate, strongestAnswer } from './early-finding'
import { aVisit, anAnswer } from './test-data'

describe('early finding', () => {
  const visit = aVisit({
    prompts: HUNT_PROMPTS,
    hunt: [
      anAnswer({ promptId: 'slow-reply', timesLastMonth: 2, bother: 3 }),
      anAnswer({ promptId: 'lost-quote', timesLastMonth: 4, bother: 2 }),
      anAnswer({ promptId: 'waiting', isProblem: false, timesLastMonth: 20, bother: 3 }),
    ],
  })

  it('takes the problem with the highest times x bother', () => {
    expect(strongestAnswer(visit)?.prompt.id).toBe('lost-quote')
  })

  it('tells what was said and holds no hours or money', () => {
    const made = earlyTemplate(visit)!

    expect(made.told).toContain('4 פעמים בחודש האחרון')
    expect(made.answers).toBe(3)
    expect(JSON.stringify(made)).not.toMatch(/₪|שקל|\d+ שעות/)
  })

  it('makes nothing while no problem was found', () => {
    expect(earlyTemplate(aVisit({ prompts: HUNT_PROMPTS }))).toBeNull()
  })
})
