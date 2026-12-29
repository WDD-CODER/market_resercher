import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { aProblem, aStep, aVisit } from '@domain/test-data'
import { Problem, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { DigComponent } from './dig.component'

describe('DigComponent', () => {
  async function render(question: string, problem: Partial<Problem> = {}) {
    const current = signal(
      aVisit({
        cursor: { stage: 'dig', prompt: 0, problem: 0, step: 0, question },
        problems: [aProblem({ told: '', steps: [], ...problem })],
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
    const press = async (selector: string) => {
      ;(page.querySelector(selector) as HTMLButtonElement).click()
      await show()
    }
    const type = async (selector: string, value: string) => {
      const field = page.querySelector(selector) as HTMLInputElement
      field.value = value
      field.dispatchEvent(new Event('input'))
      await show()
    }
    const next = () => press('[data-action="next"]')
    const events = () => ({ finished, back })
    const problemNow = () => current().problems[0]
    return { current, page, press, type, next, show, events, problemNow }
  }

  const two = () => [aStep({ id: 'a', text: 'א' }), aStep({ id: 'b', text: 'ב' })]

  it('goes through six screens and finishes after the last one', async () => {
    const { current, type, next, events, problemNow } = await render('')

    await type('[name="told"]', 'לקוחה התקשרה. חיכינו לספק.')
    await next()
    expect(problemNow().steps.map((step) => step.text)).toEqual(['לקוחה התקשרה', 'חיכינו לספק'])
    for (const screen of ['probe-1', 'probe-2', 'numbers', 'ready']) {
      await next()
      expect(current().cursor.question).toBe(screen)
    }
    await next()

    expect(events().finished).toBe(1)
    expect(problemNow().owner).toBe('unknown')
    expect(problemNow().access).toBe('unknown')
  })

  it('keeps the corrected steps while the telling is the same', async () => {
    const { next, problemNow } = await render('tell', {
      told: 'סיפור',
      trigger: 'סיפור',
      steps: two(),
    })

    await next()

    expect(problemNow().steps.map((step) => step.id)).toEqual(['a', 'b'])
  })

  it('asks before a changed telling rebuilds the corrected steps', async () => {
    const { press, next, show, problemNow, page } = await render('tell', {
      told: 'סיפור. ועוד.',
      trigger: 'סיפור',
      steps: two(),
    })

    await next()
    await press('[data-answer="no"]')
    // The answer of the dialog is not tracked by whenStable.
    await new Promise((resolve) => setTimeout(resolve))
    await show()

    expect(problemNow().steps.map((step) => step.id)).toEqual(['a', 'b'])
    expect(page.querySelector('[data-kind]')).not.toBeNull()
  })

  it('asks before a step is deleted', async () => {
    const { press, show, problemNow, page } = await render('steps', { steps: two() })

    await press('[data-action="delete"]')
    expect(problemNow().steps.length).toBe(2)
    page.querySelector<HTMLButtonElement>('[data-answer="yes"]')!.click()
    await show()

    expect(problemNow().steps.map((step) => step.id)).toEqual(['b'])
  })

  it('drops an added step that was left empty', async () => {
    const { press, problemNow } = await render('steps', { steps: two() })

    await press('[data-action="add"]')
    expect(problemNow().steps.length).toBe(3)
    await press('[data-action="back"]')

    expect(problemNow().steps.length).toBe(2)
  })

  it('opens the choices of a value and clears the waiting customer below an hour', async () => {
    const waiting = aStep({ waitMinutes: 2880, customerWaiting: true })
    const { press, problemNow } = await render('steps', { steps: [waiting] })

    await press('[data-cell="wait"]')
    await press('[role="radio"]')

    expect(problemNow().steps[0].waitMinutes).toBe(0)
    expect(problemNow().steps[0].customerWaiting).toBeFalse()
  })

  it('asks the two fixed questions and keeps the note about exceptions', async () => {
    const { page, type, problemNow } = await render('probe-1', { steps: two() })

    expect(page.textContent).toContain('מה עושים כשזה לא הולך כרגיל?')
    await type('[name="note"]', 'מתקשרים')

    expect(problemNow().probes?.[0].note).toBe('מתקשרים')
    expect(problemNow().exception).toBe('מתקשרים')
  })

  it('does not tell to choose in the help of a question with only a text box', async () => {
    const { page, press } = await render('probe-1', { steps: two() })

    await press('button[data-help]')
    const help = page.querySelector('[popover]')!.textContent

    expect(help).toContain('כותבים בכמה מילים')
    expect(help).not.toContain('בחרו')
  })

  it('leaves an unknown number empty', async () => {
    const { press, problemNow } = await render('numbers', { steps: two() })

    await press('[data-count="losses"] [data-value="2"]')
    expect(problemNow().lossesLastMonth).toBe(2)
    await press('[data-count="losses"] [data-action="unknown"]')

    expect(problemNow().lossesLastMonth).toBeNull()
  })

  it('goes back to the choice from the first screen', async () => {
    const { press, events } = await render('tell')

    await press('[data-action="back"]')

    expect(events().back).toBe(1)
  })
})
