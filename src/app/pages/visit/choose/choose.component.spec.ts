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

  it('preselects three and locks the others until one is off', async () => {
    const { button, press } = await render({})
    expect(button('[data-card="unpaid"]').disabled).toBeTrue()

    await press('[data-card="waiting"]')

    expect(button('[data-card="unpaid"]').disabled).toBeFalse()
  })

  it('keeps the steps of a problem that stays chosen', async () => {
    const kept = aProblem({ promptId: 'lost-quote', steps: [aStep()] })
    const { current, press } = await render({ problems: [kept] })

    await press('[data-card="waiting"]')
    await press('[data-action="confirm"]')

    expect(current().problems.map((problem) => problem.promptId)).toEqual(['lost-quote', 'waiting'])
    expect(current().problems[0].steps).toEqual(kept.steps)
  })

  it('says when nothing bothers enough', async () => {
    const { page } = await render({ hunt: [] })

    expect(page.textContent).toContain('לא מצאנו משהו שמציק מספיק')
    expect(page.textContent).toContain('חזרה לשאלות')
  })
})
