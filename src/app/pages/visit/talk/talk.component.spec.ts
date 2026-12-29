import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { Component, inject } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { progressOf } from '@domain/progress'
import { Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { TalkComponent } from './talk.component'
import { aResult, aTalk, aTalkVisit, anEntry, visitStore } from './talk.testing'

@Component({
  imports: [TalkComponent],
  template: '<app-talk [visit]="visits.visit()!" />',
})
class HostComponent {
  readonly visits = inject(VisitService)
}

describe('TalkComponent', () => {
  let fixture: ComponentFixture<HostComponent>
  let store: ReturnType<typeof visitStore>
  let http: HttpTestingController

  function setup(visit: Visit) {
    store = visitStore(visit)
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: VisitService, useValue: store },
      ],
    })
    http = TestBed.inject(HttpTestingController)
    fixture = TestBed.createComponent(HostComponent)
    fixture.detectChanges()
  }

  const page = () => fixture.nativeElement as HTMLElement
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve))
    fixture.detectChanges()
  }
  const press = async (action: string) => {
    const button = page().querySelector<HTMLButtonElement>(`[data-action="${action}"]`)
    expect(button).withContext(action).not.toBeNull()
    button!.click()
    await settle()
  }
  const type = (value: string) => {
    const field = page().querySelector<HTMLTextAreaElement>('textarea')!
    field.value = value
    field.dispatchEvent(new Event('input'))
    fixture.detectChanges()
  }
  const request = (path: string) => http.expectOne((made) => made.url.endsWith(path))
  const down = { status: 503, statusText: 'down' }
  const interview = () => store.visit().interview!
  const at = (prompt: number, question = '') => ({
    stage: 'talk' as const,
    prompt,
    problem: 0,
    step: 0,
    question,
  })
  const map = () => [1, 2, 3].map(() => anEntry({ part: 'map', note: 'כן' }))

  it('the header counts the telling, the map and the ten', async () => {
    setup(aTalkVisit(null, { cursor: at(0, 'tell') }))
    expect(progressOf(store.visit())).toEqual({ part: 'know', now: 1, total: 4 })

    type('אילוף כלבים ופנסיון')
    await press('next')
    request('/start').flush({
      kind: 'כלבים',
      area: 'עמק חפר',
      searchTopics: [],
      understood: '',
      questions: [1, 2, 3].map((n) => anEntry({ part: 'map', question: `שאלה ${n}` })),
    })
    await settle()

    expect(progressOf(store.visit())).toEqual({ part: 'know', now: 2, total: 4 })
    expect(page().querySelector('h1')!.textContent).toContain('שאלה 1')
    request('/research')
  })

  it('a thought is not counted', () => {
    const entries = [...map(), anEntry(), anEntry({ part: 'check' }), anEntry()]
    setup(aTalkVisit(aTalk({ entries, round: 2 }), { cursor: at(5) }))

    expect(progressOf(store.visit())).toEqual({ part: 'ask', now: 2, total: 5 })
  })

  it('a correction is sent as an answer', async () => {
    const thought = anEntry({ part: 'check', question: 'נראה שהמדפים עוצרים' })
    const entries = [...map(), anEntry({ note: 'א' }), thought, anEntry()]
    setup(aTalkVisit(aTalk({ entries, round: 2 }), { cursor: at(4) }))

    await press('not-exactly')
    type('לא המדפים, הספק')
    await press('next')

    expect(interview().entries[4].note).toBe('לא המדפים, הספק')
    expect(store.visit().cursor.prompt).toBe(5)
  })

  it('a failed round keeps the answers and can be tried again', async () => {
    setup(aTalkVisit(aTalk({ entries: map() }), { cursor: at(2) }))

    await press('next')
    request('/round').flush('', down)
    await settle()

    expect(page().textContent).toContain('לא הצלחנו להכין את השאלות הבאות')
    expect(interview().entries[2].note).toBe('כן')

    await press('retry')
    const questions = [anEntry({ question: 'ראשונה' })]
    request('/round').flush({ questions, insight: '', clues: [], theories: [] })
    await settle()

    expect(interview().round).toBe(1)
    expect(page().querySelector('h1')!.textContent).toContain('ראשונה')
  })

  it('no consent sends nothing', async () => {
    const visit = aTalkVisit(null, { cursor: at(0, 'tell') })
    setup({ ...visit, business: { ...visit.business, aiConsent: false } })

    type('מאפייה')
    await press('next')

    http.expectNone(() => true)
    expect(page().textContent).toContain('לא הצלחנו להכין את השאלות הבאות')
  })

  it('a changed answer drops the result', () => {
    const entries = [...map(), anEntry({ note: 'א' })]
    setup(aTalkVisit(aTalk({ entries, round: 1, result: aResult() }), { cursor: at(3) }))

    type('ב')

    expect(interview().result).toBeNull()
  })

  it('a changed telling starts new questions', async () => {
    setup(aTalkVisit(aTalk({ entries: map(), round: 1 }), { cursor: at(0, 'tell') }))

    type('עסק אחר')
    await press('next')
    const questions = [anEntry({ part: 'map', question: 'חדשה' })]
    request('/start').flush({ kind: 'אחר', area: '', searchTopics: [], understood: '', questions })
    await settle()

    expect(interview().telling).toBe('עסק אחר')
    expect(interview().entries.map((entry) => entry.question)).toEqual(['חדשה'])
    request('/research')
  })

  it('a failed new telling leaves the old conversation as it was', async () => {
    const entries = map()
    setup(aTalkVisit(aTalk({ entries, round: 1 }), { cursor: at(0, 'tell') }))

    type('עסק אחר')
    await press('next')
    request('/start').flush('', down)
    await settle()

    expect(interview().telling).toBe('נגרות')
    expect(interview().entries).toEqual(entries)
  })

  it('an answer given again as before keeps the result', async () => {
    const result = aResult()
    const entries = [...map(), anEntry()]
    setup(aTalkVisit(aTalk({ entries, round: 4, result }), { cursor: at(3) }))

    await press('unknown')

    expect(interview().result).toEqual(result)
  })

  it('new questions alone keep the result', async () => {
    const result = aResult()
    setup(aTalkVisit(aTalk({ entries: map(), round: 1, result }), { cursor: at(2) }))

    await press('next')
    request('/round').flush({ questions: [anEntry()], insight: '', clues: [], theories: [] })
    await settle()

    expect(interview().result).toEqual(result)
  })

  it('a dropped result takes the visit back to the conversation', () => {
    const entries = [...map(), anEntry({ note: 'א' })]
    const cursor = { ...at(3), stage: 'result' as const }
    setup(aTalkVisit(aTalk({ entries, round: 1, result: aResult() }), { cursor }))

    type('ב')

    expect(store.visit().cursor.stage).toBe('talk')
  })

  it('a question passed without an answer is told to the next round', async () => {
    const entries = [...map(), anEntry({ question: 'כמה לא חזרו?' })]
    setup(aTalkVisit(aTalk({ entries, round: 1 }), { cursor: at(3) }))

    await press('next')

    expect(request('/round').request.body.visit.said).toContain(
      jasmine.objectContaining({ question: 'כמה לא חזרו?', answer: 'לא יודעים' }),
    )
  })

  it('the last check adds two and the total becomes 12', async () => {
    const entries = [...map(), ...Array.from({ length: 10 }, () => anEntry({ note: 'כן' }))]
    setup(aTalkVisit(aTalk({ entries, round: 3 }), { cursor: at(12) }))
    expect(progressOf(store.visit())).toEqual({ part: 'ask', now: 10, total: 10 })

    await press('next')
    request('/draft')
    const questions = [anEntry(), anEntry()]
    request('/round').flush({ questions, insight: '', clues: [], theories: [] })
    await settle()

    expect(progressOf(store.visit())).toEqual({ part: 'ask', now: 11, total: 12 })
  })
})
