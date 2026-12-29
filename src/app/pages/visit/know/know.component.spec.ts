import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { knowProgress, shortDescription } from '@domain/profile'
import { aBusiness, aVisit } from '@domain/test-data'
import { Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { KnowComponent } from './know.component'

const IDS = ['offer', 'arrival', 'journey', 'people', 'records', 'risk']

describe('KnowComponent', () => {
  async function render(aiConsent = true) {
    const current = signal(
      aVisit({
        cursor: { stage: 'know', prompt: 0, problem: 0, step: 0, question: '0' },
        business: aBusiness({ kind: '', aiConsent }),
      }),
    )
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
      ],
    })
    const fixture = TestBed.createComponent(KnowComponent)
    const later = () => new Promise((resolve) => setTimeout(resolve))
    const show = async () => {
      await later()
      fixture.componentRef.setInput('visit', current())
      await fixture.whenStable()
    }
    fixture.componentRef.setInput('visit', current())
    await show()
    const page = fixture.nativeElement as HTMLElement
    const press = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)!.click()
      await show()
    }
    const type = async (selector: string, value: string) => {
      const field = page.querySelector<HTMLTextAreaElement>(selector)!
      field.value = value
      field.dispatchEvent(new Event('input'))
      await show()
    }
    const answerAll = async () => {
      for (const id of IDS) {
        await type('[name="answer"]', `תשובה ${id}`)
        await press('[data-action="next"]')
      }
    }
    const http = TestBed.inject(HttpTestingController)
    const request = (path: string) => http.expectOne((r) => r.url.endsWith(`/api/v1/ai/${path}`))
    let finished = 0
    fixture.componentInstance.finished.subscribe(() => finished++)
    return {
      current,
      page,
      press,
      type,
      answerAll,
      show,
      request,
      http,
      finished: () => finished,
    }
  }

  const summaries = () => IDS.map((id) => ({ id, text: `סיכום ${id}`, understood: true }))
  const gap = (factId: string) => ({
    factId,
    question: `מה חסר ב-${factId}?`,
    choices: [
      { id: 'a1', label: 'כך', drawing: 'yes', isProblem: false },
      { id: 'a2', label: 'אחרת', drawing: 'no', isProblem: false },
    ],
  })

  it('the total grows from 6 to 8 when two gaps arrive', async () => {
    const { current, page, answerAll, show, request } = await render()
    expect(knowProgress(current())).toEqual({ now: 1, total: 6 })

    await answerAll()
    request('know').flush({ summaries: summaries(), gaps: [gap('offer'), gap('risk')] })
    await show()

    expect(knowProgress(current())).toEqual({ now: 7, total: 8 })
    expect(page.textContent).toContain('נוספו 2 שאלות להשלמה')
    expect(page.querySelector('h1')!.textContent).toContain('מה חסר ב-offer?')
  })

  it('unknown goes on and invents nothing', async () => {
    const { current, page, press, http } = await render()

    for (const id of IDS) {
      expect(page.querySelector('[name="answer"]')).withContext(id).not.toBeNull()
      await press('[data-action="unknown"]')
    }

    http.verify()
    const { facts, gaps } = current().profile!
    expect(facts.every((fact) => fact.unknown && !fact.summary && !fact.answer)).toBeTrue()
    expect(gaps).toEqual([])
    expect(page.textContent).toContain('כך הבנו את העסק שלכם')
    expect(page.querySelectorAll('.summary-card span')[0].textContent).toContain('לא ידוע')
  })

  it('an edited summary is kept, and is what the questions are made from', async () => {
    const { current, page, press, type, answerAll, show, request } = await render()
    await answerAll()
    request('know').flush({ summaries: summaries(), gaps: [] })
    await show()

    // The questions are asked for as soon as the summary shows, and again because it was edited.
    const early = request('questions')
    expect(early.request.body.facts[0].answer).toBe('סיכום offer')
    await press('[data-fact="offer"]')
    await type('textarea[data-fact="offer"]', 'רק תיקוני מזגנים')
    await press('[data-action="confirm"]')

    const prompts = request('questions')
    expect(prompts.request.body.facts[0].answer).toBe('רק תיקוני מזגנים')
    expect(page.textContent).toContain('מכינים שאלות לעסק שלכם')
    prompts.flush({ prompts: HUNT_PROMPTS })
    await show()

    expect(current().profile!.facts[0].summary).toBe('רק תיקוני מזגנים')
    expect(current().business.kind).toBe('רק תיקוני מזגנים')
    expect(current().prompts.length).toBe(10)
  })

  it("503 shows the owner's own words", async () => {
    const { page, answerAll, show, request } = await render()

    await answerAll()
    request('know').flush({ reason: 'off' }, { status: 503, statusText: 'off' })
    await show()

    expect(page.textContent).toContain('כך הבנו את העסק שלכם')
    expect(page.textContent).toContain('תשובה journey')
  })

  it('without consent nothing is sent and the general questions are used', async () => {
    const { current, press, answerAll, http, finished } = await render(false)

    await answerAll()
    await press('[data-action="confirm"]')

    http.verify()
    expect(current().prompts).toEqual(HUNT_PROMPTS)
    expect(finished()).toBe(1)
  })

  it('starting without waiting ignores the late answer', async () => {
    const { current, press, answerAll, show, request, finished } = await render()
    await answerAll()
    request('know').flush({ summaries: summaries(), gaps: [] })
    await show()
    await press('[data-action="confirm"]')

    // Unedited, so the call made for the summary is the only one.
    const prompts = request('questions')
    await press('[data-action="skip"]')
    prompts.flush({ prompts: [] })
    await show()

    expect(current().prompts).toEqual(HUNT_PROMPTS)
    expect(finished()).toBe(1)
  })

  it('keeps the answer to a question about a missing detail on its card', async () => {
    const { page, press, answerAll, show, request } = await render()
    await answerAll()
    request('know').flush({ summaries: summaries(), gaps: [gap('offer')] })
    await show()

    await press('[role="radio"]')
    await press('[data-action="next"]')

    expect(page.querySelector('[data-fact="offer"] span')!.textContent).toContain(
      'סיכום offer מה חסר ב-offer? כך',
    )
  })

  it('later calls get every card whole, however long', async () => {
    const { current, press, answerAll, show, request } = await render()
    const long = (id: string) => `${'א'.repeat(400)} סוף-${id}`
    await answerAll()
    request('know').flush({
      summaries: IDS.map((id) => ({ id, text: long(id), understood: true })),
      gaps: [],
    })
    await show()
    await press('[data-action="confirm"]')

    const { facts } = request('questions').request.body
    IDS.forEach((id, index) => expect(facts[index].answer).toContain(`סוף-${id}`))
    expect(current().business.kind).toBe(long('offer'))
  })

  it('a very long description is cut after a word and marked', () => {
    const text = 'אבגדהו '.repeat(400).trim()

    const cut = shortDescription(text)

    expect(cut.length).toBeLessThanOrEqual(2000)
    expect(cut.endsWith('אבגדהו…')).toBeTrue()
  })

  it('a chosen answer stays chosen when its answers come back in another order', async () => {
    const { current, press, type, answerAll, show, request } = await render()
    await answerAll()
    request('know').flush({ summaries: summaries(), gaps: [gap('offer')] })
    await show()
    await press('[role="radio"]')
    for (let screen = 0; screen < 6; screen++) await press('[data-action="back"]')
    await type('[name="answer"]', 'שונה')
    for (let screen = 0; screen < 6; screen++) await press('[data-action="next"]')

    const asked = gap('offer')
    const [first, second] = asked.choices
    request('know').flush({
      summaries: summaries(),
      gaps: [
        {
          ...asked,
          choices: [
            { ...second, id: 'a1' },
            { ...first, id: 'a2' },
          ],
        },
      ],
    })
    await show()

    expect(current().profile!.gaps[0].choice).toBe('a2')
  })

  it('a second summing-up gets the corrected card, not the old answer', async () => {
    const { press, type, answerAll, show, request } = await render()
    await answerAll()
    request('know').flush({ summaries: summaries(), gaps: [] })
    await show()
    await press('[data-fact="offer"]')
    await type('textarea[data-fact="offer"]', 'בעצם רק דוודים')

    await press('[data-action="back"]')
    await type('[name="answer"]', 'ספק חדש')
    await press('[data-action="next"]')

    expect(request('know').request.body.facts[0].answer).toBe('בעצם רק דוודים')
  })

  it('a correction drops the unanswered questions from the stored visit', async () => {
    const { current, press, type, answerAll, show, request } = await render()
    await answerAll()
    request('know').flush({ summaries: summaries(), gaps: [] })
    await show()
    request('questions')
    // Questions made earlier, none of them answered yet.
    current.update((visit) => ({ ...visit, prompts: HUNT_PROMPTS }))
    await show()

    await press('[data-fact="offer"]')
    await type('textarea[data-fact="offer"]', 'רק דוודים')

    // Stored with the correction, so a reload before confirming makes them again.
    expect(current().prompts).toEqual([])
    await press('[data-action="confirm"]')
    expect(request('questions').request.body.facts[0].answer).toBe('רק דוודים')
  })
})
