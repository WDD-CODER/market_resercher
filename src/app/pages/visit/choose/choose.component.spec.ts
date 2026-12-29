import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { aProblem, aStep, aVisit, anAnswer } from '@domain/test-data'
import { Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { ChooseComponent } from './choose.component'

const HUNT = [
  anAnswer({ promptId: 'slow-reply', timesLastMonth: 9 }),
  anAnswer({ promptId: 'lost-quote', timesLastMonth: 8 }),
  anAnswer({ promptId: 'waiting', timesLastMonth: 7 }),
  anAnswer({ promptId: 'unpaid', timesLastMonth: 1 }),
]

describe('ChooseComponent', () => {
  async function render(over: Partial<Visit>) {
    const current = signal(aVisit({ prompts: HUNT_PROMPTS, hunt: HUNT, ...over }))
    TestBed.configureTestingModule({
      providers: [
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
      ],
    })
    const fixture = TestBed.createComponent(ChooseComponent)
    fixture.componentRef.setInput('visit', current())
    await fixture.whenStable()
    const page = fixture.nativeElement as HTMLElement
    const button = (selector: string) => page.querySelector(selector) as HTMLButtonElement
    const press = async (selector: string) => {
      button(selector).click()
      await fixture.whenStable()
    }
    return { current, page, button, press }
  }

  it('preselects the strongest problem and takes one only', async () => {
    const { button, press } = await render({})
    expect(button('[data-card="slow-reply"]').getAttribute('aria-pressed')).toBe('true')

    await press('[data-card="waiting"]')

    expect(button('[data-card="slow-reply"]').getAttribute('aria-pressed')).toBe('false')
    expect(button('[data-card="waiting"]').getAttribute('aria-pressed')).toBe('true')
  })

  it('leaves out a checked problem and adds the next one after it', async () => {
    const done = aProblem({ promptId: 'slow-reply', told: '', owner: 'me', access: 'me' })
    const { current, page, press } = await render({ problems: [done] })
    expect(page.querySelector('[data-card="slow-reply"]')).toBeNull()

    await press('[data-action="confirm"]')

    expect(current().problems.map((problem) => problem.promptId)).toEqual([
      'slow-reply',
      'lost-quote',
    ])
    expect(current().cursor.problem).toBe(1)
  })

  it('keeps the steps of a problem that is chosen again', async () => {
    const kept = aProblem({ promptId: 'lost-quote', told: 'סיפור', steps: [aStep()] })
    const { current, press } = await render({ problems: [kept] })

    await press('[data-action="confirm"]')

    expect(current().problems).toEqual([kept])
  })

  it('says when nothing bothers enough', async () => {
    const { page } = await render({ hunt: [] })

    expect(page.textContent).toContain('לא מצאנו משהו שמציק מספיק')
    expect(page.textContent).toContain('חזרה לשאלות')
  })
})
