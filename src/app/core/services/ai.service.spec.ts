import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { aBusiness, aVisit, anAnswer, theWorkedExample } from '@domain/test-data'
import { DRAWING_IDS } from '@models/visit.model'
import serverDrawingIds from '../../../../server/utils/drawing-ids.json'
import { AiService } from './ai.service'

describe('AiService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    return { ai: TestBed.inject(AiService), http: TestBed.inject(HttpTestingController) }
  }

  const consented = aBusiness({ aiConsent: true })
  /** A confirmed summary of one subject. */
  const summed = {
    facts: [
      { id: 'offer' as const, answer: '', unknown: false, summary: 'מזגנים', confirmed: true },
    ],
    gaps: [],
  }

  it('without consent no call is made', async () => {
    const { ai, http } = setup()

    expect(await ai.questions(aVisit())).toBeNull()
    expect(await ai.more(aVisit({ prompts: HUNT_PROMPTS }))).toBeNull()
    expect(await ai.finding(aVisit({ problems: [theWorkedExample()] }))).toBeNull()

    http.verify()
  })

  it('sends no name, contact or phone', async () => {
    const { ai, http } = setup()

    const reply = ai.questions(aVisit({ business: consented, profile: summed }))
    const request = http.expectOne((r) => r.url.endsWith('/api/v1/ai/questions'))
    const { facts, people } = request.request.body
    expect(people).toBe(4)
    expect(facts[0]).toEqual({ id: 'offer', answer: 'מזגנים', unknown: false })
    expect(JSON.stringify(request.request.body)).not.toContain('מזגני הצפון')
    request.flush({ prompts: HUNT_PROMPTS })

    expect((await reply)?.length).toBe(10)
  })

  it('asks about the same summary once', async () => {
    const { ai, http } = setup()
    const visit = aVisit({ business: consented, profile: summed })

    const first = ai.questions(visit)
    const second = ai.questions(visit)
    http.expectOne((r) => r.url.endsWith('/api/v1/ai/questions')).flush({ prompts: HUNT_PROMPTS })

    expect(await first).toEqual(await second)
    http.verify()
  })

  it('sends the words of an answer with the finding', () => {
    const { ai, http } = setup()
    const visit = aVisit({
      business: consented,
      prompts: HUNT_PROMPTS,
      hunt: [anAnswer({ choice: 'no' })],
      problems: [theWorkedExample()],
    })

    void ai.finding(visit)
    const request = http.expectOne((r) => r.url.endsWith('/api/v1/ai/finding'))

    expect(request.request.body.hunt[0].choice).toBe('לא חזרנו')
    expect(JSON.stringify(request.request.body)).not.toContain('מזגני הצפון')
  })

  it('gives null when the server answers 503', async () => {
    const { ai, http } = setup()

    const reply = ai.questions(aVisit({ business: consented, profile: summed }))
    http
      .expectOne((r) => r.url.endsWith('/api/v1/ai/questions'))
      .flush({ reason: 'off' }, { status: 503, statusText: 'off' })

    expect(await reply).toBeNull()
  })

  it('sends only the six subjects and the head count to be understood', () => {
    const { ai, http } = setup()

    void ai.know(aVisit({ business: aBusiness({ aiConsent: true, tools: ['excel'], kind: '' }) }))
    const request = http.expectOne((r) => r.url.endsWith('/api/v1/ai/know'))

    expect(request.request.body.people).toBe(4)
    expect(request.request.body.facts.length).toBe(6)
    expect(request.request.body.facts[4]).toEqual({ id: 'records', answer: 'אקסל', unknown: false })
    expect(JSON.stringify(request.request.body)).not.toContain('מזגני הצפון')
  })

  it('knows the same pictures as the server', () => {
    expect(serverDrawingIds).toEqual([...DRAWING_IDS])
  })
})
