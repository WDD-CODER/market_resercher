import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { aBusiness, aVisit } from '@domain/test-data'
import { Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { BusinessComponent } from './business.component'

describe('BusinessComponent', () => {
  async function render(visit: Visit) {
    const current = signal(visit)
    TestBed.configureTestingModule({
      providers: [
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
      ],
    })
    const fixture = TestBed.createComponent(BusinessComponent)
    const show = async () => {
      fixture.componentRef.setInput('visit', current())
      await fixture.whenStable()
    }
    await show()
    const page = fixture.nativeElement as HTMLElement
    const type = async (name: string, value: string) => {
      const input = page.querySelector(`[name="${name}"]`) as HTMLInputElement
      input.value = value
      input.dispatchEvent(new Event('input'))
      await show()
      return input
    }
    const button = (selector: string) => page.querySelector(selector) as HTMLButtonElement
    const press = async (selector: string) => {
      button(selector).click()
      await show()
    }
    let starts = 0
    fixture.componentInstance.start.subscribe(() => starts++)
    return { current, type, page, button, press, starts: () => starts }
  }

  const fresh = () =>
    aVisit({
      cursor: { stage: 'business', prompt: 0, problem: 0, step: 0, question: '' },
      business: aBusiness({ aiConsent: false }),
    })

  it('takes digits and commas, and stores null for an empty number', async () => {
    const { current, type } = await render(aVisit())

    const input = await type('averageSale', '1,8a00')
    expect(input.value).toBe('1,800')
    expect(current().business.averageSale).toBe(1800)

    await type('averageSale', '')
    expect(current().business.averageSale).toBeNull()
  })

  it('the title, inside its help, takes a whole row of the form', async () => {
    const { page } = await render(aVisit())

    const title = page.querySelector('form > app-help')!
    expect(getComputedStyle(title).gridColumnStart).toBe('1')
    expect(getComputedStyle(title).gridColumnEnd).toBe('-1')
  })

  it('shows who keeps the answers before the first question', async () => {
    const { page, button, press, starts } = await render(fresh())

    await press('[type="submit"]')

    expect(page.textContent).toContain('מי שומר את התשובות')
    expect(button('[data-action="start"]').disabled).toBeTrue()
    expect(starts()).toBe(0)
  })

  it('starts with or without AI, as the owner chooses', async () => {
    for (const [choice, consent] of [
      ['agree', true],
      ['no-ai', false],
    ] as const) {
      TestBed.resetTestingModule()
      const { current, press, starts } = await render(fresh())

      await press('[type="submit"]')
      await press(`[data-action="${choice}"]`)
      await press('[data-action="start"]')

      expect(current().business.aiConsent).toBe(consent)
      expect(current().cursor.question).toBe('0')
      expect(starts()).toBe(1)
    }
  })

  it('a visit that already has its questions can still turn the AI off or on', async () => {
    for (const consent of [true, false]) {
      TestBed.resetTestingModule()
      const visit = aVisit({
        prompts: HUNT_PROMPTS,
        business: aBusiness({ aiConsent: consent }),
      })
      const { current, button, press, starts } = await render(visit)

      await press('[type="submit"]')
      // What was chosen before is still chosen.
      expect(button('[data-action="start"]').disabled).toBeFalse()
      await press(`[data-action="${consent ? 'no-ai' : 'agree'}"]`)
      await press('[data-action="start"]')

      expect(current().business.aiConsent).toBe(!consent)
      expect(current().cursor.question).toBe('')
      expect(starts()).toBe(1)
    }
  })

  it('the check mark stays beside the text of the chosen row', async () => {
    const { button, press } = await render(fresh())

    await press('[type="submit"]')
    await press('[data-action="agree"]')

    const agree = button('[data-action="agree"]')
    const text = document.createRange()
    text.selectNodeContents(agree.lastChild!)
    const mark = agree.querySelector('span')!.getBoundingClientRect()
    const words = text.getBoundingClientRect()
    // Side by side, whichever way the line runs.
    const apart = Math.max(words.left - mark.right, mark.left - words.right)
    expect(apart).toBeLessThan(40)
  })
})
