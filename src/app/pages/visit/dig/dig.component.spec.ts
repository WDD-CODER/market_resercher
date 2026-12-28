import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { aProblem, aStep, aVisit } from '@domain/test-data'
import { Problem, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { DigComponent } from './dig.component'

describe('DigComponent', () => {
  async function render(
    question: string,
    step = 0,
    problems: Problem[] = [aProblem({ steps: [] })],
  ) {
    const current = signal(
      aVisit({
        cursor: { stage: 'dig', prompt: 0, problem: 0, step, question },
        problems,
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
    const fixture = TestBed.createComponent(DigComponent)
    let finished = 0
    let back = 0
    fixture.componentInstance.finished.subscribe(() => finished++)
    fixture.componentInstance.back.subscribe(() => back++)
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
    const type = async (selector: string, value: string) => {
      const field = page.querySelector(selector) as HTMLInputElement
      field.value = value
      field.dispatchEvent(new Event('input'))
      await show()
    }
    const action = (name: string) =>
      page.querySelector<HTMLButtonElement>(`[data-action="${name}"]`)
    const events = () => ({ finished, back })
    return { current, page, press, type, action, events }
  }

  const steps = (count: number) =>
    Array.from({ length: count }, (_, index) => aStep({ id: `s${index}`, text: `שלב ${index}` }))

  it('draws a step as soon as its text is typed, and only then goes on', async () => {
    const { current, page, type, action } = await render('step-what')
    expect(action('next')!.disabled).toBeTrue()
    expect(action('end')).toBeNull()

    await type('[name="what"]', 'כתבתי הצעה')

    expect(current().problems[0].steps[0].text).toBe('כתבתי הצעה')
    expect(current().problems[0].steps[0].kind).toBe('human')
    expect(page.querySelector('app-process-path')!.textContent).toContain('כתבתי הצעה')
    expect(action('next')!.disabled).toBeFalse()
  })

  it('offers the end from the second step', async () => {
    const { current, press, action } = await render('step-what', 1, [aProblem({ steps: steps(1) })])

    await press('[data-action="end"]')

    expect(action('end')).toBeNull()
    expect(current().cursor.question).toBe('marks')
  })

  it('drops a step that only got a kind when the owner says that was the end', async () => {
    const { current, press } = await render('step-what', 1, [aProblem({ steps: steps(1) })])

    await press('[role="radio"]', 0)
    expect(current().problems[0].steps.length).toBe(2)
    await press('[data-action="end"]')

    expect(current().problems[0].steps.length).toBe(1)
  })

  it('stops politely at twenty steps', async () => {
    const { page, action } = await render('step-what', 20, [aProblem({ steps: steps(20) })])

    expect(page.querySelector('[name="what"]')).toBeNull()
    expect(action('next')).toBeNull()
    expect(action('end')).not.toBeNull()
  })

  it('shows the wait in the path and whether the customer waited', async () => {
    const { current, page, press } = await render('step-wait', 0, [aProblem({ steps: steps(1) })])

    await press('[role="radio"]', 3)
    await press('[data-customer="yes"]')

    expect(current().problems[0].steps[0].waitMinutes).toBe(2880)
    expect(current().problems[0].steps[0].customerWaiting).toBeTrue()
    const path = page.querySelector('app-process-path')!.textContent
    expect(path).toContain('יומיים המתנה')
    expect(path).toContain('והלקוח מחכה')
  })

  it('a wait below an hour clears customerWaiting', async () => {
    const waiting = aStep({ waitMinutes: 2880, customerWaiting: true })
    const { current, page, press } = await render('step-wait', 0, [aProblem({ steps: [waiting] })])

    await press('[role="radio"]', 0)

    expect(current().problems[0].steps[0].waitMinutes).toBe(0)
    expect(current().problems[0].steps[0].customerWaiting).toBeFalse()
    expect(page.querySelector('[data-customer]')).toBeNull()
  })

  it('takes another time in days', async () => {
    const { current, press, type } = await render('step-wait', 0, [aProblem({ steps: steps(1) })])

    await press('[data-action="other"]')
    await press('[data-unit="days"]')
    await type('[name="wait"]', '3')

    expect(current().problems[0].steps[0].waitMinutes).toBe(4320)
  })

  it('keeps the chosen unit while a part of a day is typed', async () => {
    const { current, page, press, type } = await render('step-wait', 0, [
      aProblem({ steps: steps(1) }),
    ])

    await press('[data-action="other"]')
    await press('[data-unit="days"]')
    await type('[name="wait"]', '1.5')

    expect(current().problems[0].steps[0].waitMinutes).toBe(2160)
    expect(page.querySelector<HTMLInputElement>('[name="wait"]')!.value).toBe('1.5')
    expect(page.querySelector('[data-unit="days"]')!.getAttribute('aria-pressed')).toBe('true')
  })

  it('marks a step and clears the text when the switch goes off', async () => {
    const { current, press, type } = await render('marks', 1, [aProblem({ steps: steps(1) })])

    await press('[data-mark="lookedFor"]')
    await type('[name="lookedFor-s0"]', 'מחיר')
    await press('[data-mark="typedTwice"]')
    expect(current().problems[0].steps[0].lookedFor).toBe('מחיר')
    expect(current().problems[0].steps[0].typedTwice).toBeTrue()

    await press('[data-mark="lookedFor"]')
    expect(current().problems[0].steps[0].lookedFor).toBe('')
  })

  it('leaves an unknown loss empty', async () => {
    const { current, press, type } = await render('loss', 0, [aProblem()])

    await type('[name="losses"]', '2')
    expect(current().problems[0].lossesLastMonth).toBe(2)
    await press('[data-action="unknown"]')

    expect(current().problems[0].lossesLastMonth).toBeNull()
  })

  it('goes to the next problem and finishes after the last one', async () => {
    const two = [aProblem({ id: 'one' }), aProblem({ id: 'two' })]
    const { current, press, events } = await render('cases', 0, two)

    await press('[data-action="next"]')
    expect(current().cursor).toEqual(jasmine.objectContaining({ problem: 1, question: 'trigger' }))

    for (let count = 0; count < 2; count++) await press('[data-action="back"]')
    expect(current().cursor).toEqual(jasmine.objectContaining({ problem: 0, question: 'loss' }))
    expect(events()).toEqual({ finished: 0, back: 0 })
  })

  it('finishes after the cases of the last problem', async () => {
    const { current, press, events } = await render('cases', 0, [aProblem()])

    await press('[data-action="next"]')

    expect(events().finished).toBe(1)
    expect(current().cursor.problem).toBe(0)
  })

  it('goes back to the choice from the first question', async () => {
    const { press, events } = await render('trigger')

    await press('[data-action="back"]')

    expect(events().back).toBe(1)
  })
})
