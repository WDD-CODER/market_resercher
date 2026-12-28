import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { aVisit, theWorkedExample } from '@domain/test-data'
import { Problem, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { ReviewComponent } from './review.component'

describe('ReviewComponent', () => {
  const second = theWorkedExample({ id: 'second', title: 'שנייה', ease: 1 })

  async function render(problems: Problem[] = [theWorkedExample(), second]) {
    const current = signal(aVisit({ problems }))
    TestBed.configureTestingModule({
      providers: [
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
      ],
    })
    const fixture = TestBed.createComponent(ReviewComponent)
    fixture.componentRef.setInput('visit', current())
    const show = async () => {
      await fixture.whenStable()
      fixture.componentRef.setInput('visit', current())
      await fixture.whenStable()
    }
    await show()
    const page = fixture.nativeElement as HTMLElement
    const press = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)!.click()
      await show()
    }
    const type = async (name: string, value: string) => {
      const field = page.querySelector<HTMLTextAreaElement>(`[name="${name}"]`)!
      field.value = value
      field.dispatchEvent(new Event('input'))
      await show()
    }
    const titles = () =>
      Array.from(page.querySelectorAll('article h3 span:first-child'), (title) =>
        title.textContent!.trim(),
      )
    return { current, page, press, type, titles }
  }

  const score = (id: string, field: string, value: number) =>
    `[data-problem="${id}"] [data-score="${field}"] [data-value="${value}"]`

  it('fills the finding when there is none', async () => {
    const { current } = await render()

    expect(current().finding).toEqual(
      jasmine.objectContaining({ problemId: 'problem', stepId: 'lookup', edited: false }),
    )
  })

  it('ranks again on a score and rewrites wording Dan has not edited', async () => {
    const { current, press, titles } = await render()
    expect(titles()).toEqual(['1. הצעות מחיר', '2. שנייה'])

    await press(score('second', 'ease', 3))
    await press(score('second', 'info', 3))

    expect(titles()).toEqual(['1. שנייה', '2. הצעות מחיר'])
    expect(current().finding?.problemId).toBe('second')
    expect(current().finding?.headline).toContain('שנייה')
  })

  it('asks before replacing edited wording, and keeps it on no', async () => {
    const { current, page, press, type } = await render()
    await type('headline', 'המשפט שלי')

    await press(score('second', 'ease', 3))
    expect(page.querySelector('dialog')!.textContent).toContain('לעדכן גם את הניסוח?')
    await press('[data-answer="no"]')

    expect(current().finding).toEqual(
      jasmine.objectContaining({ headline: 'המשפט שלי', edited: true }),
    )
    expect(current().problems[1].ease).toBe(3)
  })

  it('replaces edited wording on yes', async () => {
    const { current, press, type } = await render()
    await type('headline', 'המשפט שלי')

    await press(score('second', 'ease', 3))
    await press('[data-answer="yes"]')

    expect(current().finding?.headline).not.toBe('המשפט שלי')
    expect(current().finding?.edited).toBeFalse()
  })

  it('takes a tapped step as the problem step, and moves it to another group', async () => {
    const { current, page, press } = await render()

    await press('[data-step="retype"]')
    await press('[data-action="problem-step"]')
    await press('[data-group="people"]')

    expect(current().finding?.stepId).toBe('retype')
    expect(current().problems[0].steps[2].group).toBe('people')
    expect(page.querySelector('[data-group="people"]')!.getAttribute('aria-pressed')).toBe('true')
  })
})
