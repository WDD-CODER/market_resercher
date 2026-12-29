import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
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
        provideHttpClient(),
        provideHttpClientTesting(),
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
    const start = () => page.querySelector('[type="submit"]') as HTMLButtonElement
    const http = TestBed.inject(HttpTestingController)
    let starts = 0
    fixture.componentInstance.start.subscribe(() => starts++)
    /** Starts a visit with consent and gives the request for the adapted questions. */
    const ask = async () => {
      start().click()
      await show()
      return http.expectOne((r) => r.url.endsWith('/api/v1/ai/prompts'))
    }
    return { current, type, start, page, show, ask, starts: () => starts }
  }

  const consented = () => aVisit({ business: aBusiness({ aiConsent: true }) })
  const adapted = HUNT_PROMPTS.map((prompt) => ({ ...prompt, title: 'של המאפייה' }))
  const later = () => new Promise((resolve) => setTimeout(resolve))

  it('starts only with a description, and takes the general questions', async () => {
    const { current, type, start } = await render(aVisit({ business: aBusiness({ kind: '' }) }))
    expect(start().disabled).toBeTrue()

    await type('kind', 'מאפייה')
    start().click()

    expect(current().prompts.length).toBe(10)
  })

  it('takes digits and commas, and stores null for an empty number', async () => {
    const { current, type } = await render(aVisit())

    const input = await type('averageSale', '1,8a00')
    expect(input.value).toBe('1,800')
    expect(current().business.averageSale).toBe(1800)

    await type('averageSale', '')
    expect(current().business.averageSale).toBeNull()
  })

  it('waits for the adapted questions and uses them', async () => {
    const { current, page, ask, starts } = await render(consented())

    const request = await ask()
    expect(page.textContent).toContain('מכינים שאלות לעסק שלכם')
    request.flush({ prompts: adapted })
    await later()

    expect(current().prompts[0].title).toBe('של המאפייה')
    expect(starts()).toBe(1)
  })

  it('starting without waiting ignores the late answer', async () => {
    const { current, page, show, ask, starts } = await render(consented())

    const request = await ask()
    page.querySelector<HTMLButtonElement>('[data-action="skip"]')!.click()
    await show()
    request.flush({ prompts: adapted })
    await later()

    expect(current().prompts).toEqual(HUNT_PROMPTS)
    expect(starts()).toBe(1)
  })

  it('503 shows the general questions', async () => {
    const { current, ask, starts } = await render(consented())

    const request = await ask()
    request.flush({ reason: 'off' }, { status: 503, statusText: 'off' })
    await later()

    expect(current().prompts).toEqual(HUNT_PROMPTS)
    expect(starts()).toBe(1)
  })
})
