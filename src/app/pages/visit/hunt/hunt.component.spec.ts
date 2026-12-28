import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { aVisit } from '@domain/test-data'
import { Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { HuntComponent } from './hunt.component'

describe('HuntComponent', () => {
  async function render() {
    const current = signal(
      aVisit({
        prompts: HUNT_PROMPTS,
        cursor: { stage: 'hunt', prompt: 0, problem: 0, step: 0, question: '' },
      }),
    )
    TestBed.configureTestingModule({
      providers: [
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
      ],
    })
    const fixture = TestBed.createComponent(HuntComponent)
    const show = async () => {
      fixture.componentRef.setInput('visit', current())
      await fixture.whenStable()
    }
    await show()
    const page = fixture.nativeElement as HTMLElement
    const press = async (selector: string, index = 0) => {
      ;(page.querySelectorAll(selector)[index] as HTMLButtonElement).click()
      await show()
    }
    return { current, page, press }
  }

  it('stores a problem with a count of 1 and the middle face, and lists it after next', async () => {
    const { current, page, press } = await render()

    await press('[role="radio"]', 2)
    expect(current().hunt).toEqual([
      {
        promptId: 'slow-reply',
        isProblem: true,
        choice: 'day',
        note: '',
        timesLastMonth: 1,
        bother: 2,
      },
    ])

    await press('[data-action="next"]')
    expect(current().cursor.prompt).toBe(1)
    expect(page.querySelector('.found')?.textContent).toContain('לקוחות שמחכים לתשובה')
  })

  it('hides the count and faces for a choice that is no problem', async () => {
    const { current, page, press } = await render()

    await press('[role="radio"]', 0)

    expect(current().hunt[0].isProblem).toBeFalse()
    expect(current().hunt[0].timesLastMonth).toBeNull()
    expect(page.querySelector('app-number-stepper')).toBeNull()
  })

  it('not a problem stores it and moves on', async () => {
    const { current, press } = await render()

    await press('[data-action="none"]')

    expect(current().hunt[0].isProblem).toBeFalse()
    expect(current().cursor.prompt).toBe(1)
  })

  it('swaps an adapted question to the general one until it is answered', async () => {
    const { current, page, press } = await render()
    expect(page.querySelector('[data-action="general"]')).toBeNull()

    current.update((visit) => ({
      ...visit,
      prompts: visit.prompts.map((prompt) => ({ ...prompt, question: 'שאלה של מוסך?' })),
    }))
    await press('[data-action="note"]')
    await press('[data-action="general"]')

    expect(current().prompts[0]).toEqual(HUNT_PROMPTS[0])
    expect(current().prompts[1].question).toBe('שאלה של מוסך?')
    expect(page.querySelector('[data-action="general"]')).toBeNull()
  })
})
