import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { aBusiness, aVisit } from '@domain/test-data'
import { HuntPrompt, Visit } from '@models/visit.model'
import { AiService } from '@services/ai.service'
import { QuestionBankService } from '@services/question-bank.service'
import { VisitService } from '@services/visit.service'
import { HuntComponent } from './hunt.component'

const extra = (id: string): HuntPrompt => ({
  ...HUNT_PROMPTS[0],
  id,
  question: `שאלה נוספת ${id}?`,
  purpose: 'לברר',
  topic: id,
})

/** A visit on its last question, about a business the AI was told about. */
const atTheEnd = (): Partial<Visit> => ({
  business: aBusiness({ aiConsent: true }),
  profile: { facts: [], gaps: [] },
  cursor: { stage: 'hunt', prompt: 9, problem: 0, step: 0, question: '' },
})

describe('HuntComponent', () => {
  async function render(over: Partial<Visit> = {}, more: HuntPrompt[] | null = []) {
    const current = signal(
      aVisit({
        prompts: HUNT_PROMPTS,
        cursor: { stage: 'hunt', prompt: 0, problem: 0, step: 0, question: '' },
        ...over,
      }),
    )
    const ai = jasmine.createSpyObj<AiService>('AiService', ['more'])
    ai.more.and.resolveTo(more)
    const bank = jasmine.createSpyObj<QuestionBankService>('QuestionBankService', [
      'list',
      'save',
      'remove',
    ])
    bank.list.and.resolveTo([])
    bank.save.and.callFake(async (prompt) => ({
      ...prompt,
      _id: 'saved-1',
      topic: '',
      purpose: '',
      businessKind: '',
      timesUsed: 0,
    }))
    bank.remove.and.resolveTo()
    TestBed.configureTestingModule({
      providers: [
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
        { provide: AiService, useValue: ai },
        { provide: QuestionBankService, useValue: bank },
      ],
    })
    const fixture = TestBed.createComponent(HuntComponent)
    let finished = 0
    fixture.componentInstance.finished.subscribe(() => finished++)
    const show = async () => {
      await new Promise((resolve) => setTimeout(resolve))
      fixture.componentRef.setInput('visit', current())
      await fixture.whenStable()
    }
    fixture.componentRef.setInput('visit', current())
    await show()
    const page = fixture.nativeElement as HTMLElement
    const press = async (selector: string, index = 0) => {
      ;(page.querySelectorAll(selector)[index] as HTMLButtonElement).click()
      await show()
    }
    return { current, page, press, ai, bank, finished: () => finished }
  }

  it('the total becomes 12 after two more', async () => {
    const { current, page, press, finished } = await render(atTheEnd(), [
      extra('q11'),
      extra('q12'),
    ])

    await press('[data-action="next"]')

    expect(current().prompts.length).toBe(12)
    expect(page.querySelector('h1')!.textContent).toContain('חסרים לנו שני פרטים')
    expect(finished()).toBe(0)

    await press('[data-action="open"]')
    expect(current().cursor.prompt).toBe(10)
    expect(page.querySelector('h1')!.textContent).toContain('שאלה נוספת q11?')
  })

  it('more is asked once', async () => {
    const { current, press, ai, finished } = await render(atTheEnd())

    await press('[data-action="next"]')
    await press('[data-action="next"]')

    expect(ai.more).toHaveBeenCalledTimes(1)
    expect(current().moreAsked).toBeTrue()
    expect(finished()).toBe(2)
  })

  it('goes straight on when the AI fails', async () => {
    const { current, press, finished } = await render(atTheEnd(), null)

    await press('[data-action="none"]')

    expect(current().prompts.length).toBe(10)
    expect(finished()).toBe(1)
  })

  it('never passes twelve questions', async () => {
    const { current, press } = await render(atTheEnd(), [extra('a'), extra('b'), extra('c')])

    await press('[data-action="next"]')

    expect(current().prompts.length).toBe(12)
  })

  it('skip goes on to the choice', async () => {
    const { current, press, finished } = await render(atTheEnd(), [extra('q11')])

    await press('[data-action="next"]')
    await press('[data-action="drop"]')

    expect(current().prompts.length).toBe(10)
    expect(current().cursor.question).toBe('')
    expect(finished()).toBe(1)
  })

  it('the bookmark toggles', async () => {
    const { page, press, bank } = await render({ prompts: [extra('q1'), ...HUNT_PROMPTS] })
    const mark = () => page.querySelector('[data-action="bookmark"]')!
    expect(mark().getAttribute('aria-pressed')).toBe('false')

    await press('[data-action="bookmark"]')
    expect(mark().getAttribute('aria-pressed')).toBe('true')
    expect(bank.save).toHaveBeenCalledTimes(1)

    await press('[data-action="bookmark"]')
    expect(mark().getAttribute('aria-pressed')).toBe('false')
    expect(bank.remove).toHaveBeenCalledOnceWith('saved-1')
  })

  it('shows no bookmark on a general question, and disables it offline', async () => {
    const general = await render()
    expect(general.page.querySelector('[data-action="bookmark"]')).toBeNull()

    TestBed.resetTestingModule()
    const { page } = await render({ prompts: [extra('q1')] })
    window.dispatchEvent(new Event('offline'))
    await new Promise((resolve) => setTimeout(resolve))

    const mark = page.querySelector<HTMLButtonElement>('[data-action="bookmark"]')!
    expect(mark.disabled).toBeTrue()
    window.dispatchEvent(new Event('online'))
  })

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
