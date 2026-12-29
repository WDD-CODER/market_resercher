import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { wordedVisit } from '@domain/finding'
import { aBusiness, aVisit, theWorkedExample } from '@domain/test-data'
import { Problem, Visit } from '@models/visit.model'
import { AiService, AiWording } from '@services/ai.service'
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

  describe('with consent', () => {
    const wording = {
      headline: 'מחיר שמחכה יומיים',
      before: 'מחפשים מחיר',
      after: 'המחיר מופיע מיד',
      sources: ['lookup'],
      scores: { ease: 3, info: 3, safety: 3 } as const,
      problemTitle: 'מחירים שמחכים',
    }

    async function open(over: Partial<Visit> = {}, reply: AiWording | null = wording) {
      const ai = jasmine.createSpyObj<AiService>('AiService', ['isOn', 'finding'])
      ai.isOn.and.resolveTo(true)
      ai.finding.and.resolveTo(reply)
      const current = signal(
        aVisit({
          business: aBusiness({ aiConsent: true }),
          problems: [theWorkedExample()],
          ...over,
        }),
      )
      TestBed.configureTestingModule({
        providers: [
          { provide: AiService, useValue: ai },
          {
            provide: VisitService,
            useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
          },
        ],
      })
      const fixture = TestBed.createComponent(ReviewComponent)
      fixture.componentRef.setInput('visit', current())
      const show = async () => {
        await new Promise((resolve) => setTimeout(resolve))
        fixture.componentRef.setInput('visit', current())
        await fixture.whenStable()
      }
      await show()
      const page = fixture.nativeElement as HTMLElement
      const press = async (selector: string) => {
        page.querySelector<HTMLButtonElement>(selector)!.click()
        await show()
      }
      return { ai, current, page, press }
    }

    it('takes the wording, the title and the proposed scores of the AI', async () => {
      const { current } = await open()

      expect(current().finding).toEqual(
        jasmine.objectContaining({ headline: 'מחיר שמחכה יומיים', sources: ['lookup'] }),
      )
      expect(current().problems[0]).toEqual(
        jasmine.objectContaining({ title: 'מחירים שמחכים', ease: 3, info: 3, safety: 3 }),
      )
    })

    it('uses the fixed wording when the AI gives none', async () => {
      const { current } = await open({}, null)

      expect(current().finding?.after).toBe('המידע מגיע אליכם בלי לחפש ובלי לשאול.')
    })

    it('keeps the AI wording when the review is opened again, without a call', async () => {
      const finding = {
        problemId: 'problem',
        stepId: 'lookup',
        headline: 'ניסוח קודם',
        before: 'א',
        after: 'ב',
        sources: ['lookup'],
        edited: false,
        nextMeeting: null,
      }

      const visit = aVisit({ problems: [theWorkedExample()] })
      const worded = wordedVisit(visit, { ...wording, ...finding }, false)

      const { ai, current } = await open({ finding: worded.finding })

      expect(ai.finding).not.toHaveBeenCalled()
      expect(current().finding?.headline).toBe('ניסוח קודם')
    })

    it('asks before new wording replaces text Dan edited', async () => {
      const finding = {
        problemId: 'problem',
        stepId: 'lookup',
        headline: 'המשפט שלי',
        before: 'א',
        after: 'ב',
        sources: ['lookup'],
        edited: true,
        nextMeeting: null,
      }
      const { ai, current, press } = await open({ finding })

      await press('[data-action="reword"]')
      await press('[data-answer="no"]')
      expect(ai.finding).not.toHaveBeenCalled()

      await press('[data-action="reword"]')
      await press('[data-answer="yes"]')

      expect(current().finding?.headline).toBe('מחיר שמחכה יומיים')
      expect(current().problems[0].ease).toBe(2)
    })
  })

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

  it('no field or unchosen button has the colour it lies on', async () => {
    const { page } = await render()
    const clear = 'rgba(0, 0, 0, 0)'
    const colour = (element: Element) => getComputedStyle(element).backgroundColor
    const behind = (element: Element) => {
      let up = element.parentElement
      while (up && colour(up) === clear) up = up.parentElement
      return up ? colour(up) : clear
    }
    const controls = Array.from(
      page.querySelectorAll('.card textarea, .card button:not(.c-button--primary)'),
    )

    expect(controls.length).toBeGreaterThan(5)
    for (const control of controls) {
      expect(colour(control)).withContext(control.textContent!.trim()).not.toBe(behind(control))
    }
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
