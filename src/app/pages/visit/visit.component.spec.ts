import { Component, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { aVisit } from '@domain/test-data'
import { Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { VisitComponent } from './visit.component'

@Component({ template: '' })
class ListStubComponent {}

describe('VisitComponent', () => {
  async function open(address: string, result: 'ok' | 'missing', visit: Visit | null) {
    const service = {
      visit: signal(visit),
      saveState: signal('saved'),
      conflict: signal(null),
      open: () => Promise.resolve(result),
      close: () => undefined,
      update: () => undefined,
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: ListStubComponent },
          { path: 'visit/:id/:stage', component: VisitComponent },
        ]),
        { provide: VisitService, useValue: service },
      ],
    })
    const harness = await RouterTestingHarness.create(address)
    await harness.fixture.whenStable()
    return TestBed.inject(Router)
  }

  it('returns to the list with a message for a visit that does not exist', async () => {
    const router = await open('/visit/none/business', 'missing', null)

    expect(router.url).toBe('/')
    expect(router.lastSuccessfulNavigation()?.extras.state).toEqual({ notice: 'visit.missing' })
  })

  it('stop and return keep the place', async () => {
    const visit = signal(
      aVisit({
        cursor: { stage: 'hunt', prompt: 3, problem: 0, step: 0, question: '' },
        prompts: HUNT_PROMPTS,
      }),
    )
    const service = {
      visit,
      saveState: signal('saved'),
      conflict: signal(null),
      open: () => Promise.resolve('ok'),
      close: () => undefined,
      update: (change: (v: Visit) => Visit) => visit.update(change),
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'visit/:id/:stage', component: VisitComponent }]),
        { provide: VisitService, useValue: service },
      ],
    })
    const harness = await RouterTestingHarness.create('/visit/visit/hunt')
    const router = TestBed.inject(Router)
    const page = () => harness.fixture.nativeElement as HTMLElement
    const press = async (selector: string) => {
      const button = page().querySelector<HTMLButtonElement>(selector)
      expect(button).withContext(selector).not.toBeNull()
      button?.click()
      // The answer of a dialog and the navigation after it are not tracked by whenStable.
      await new Promise((resolve) => setTimeout(resolve, 50))
      await harness.fixture.whenStable()
    }
    await harness.fixture.whenStable()
    expect(page().textContent).toContain('שאלה 4 מתוך 10')

    await press('[data-action="stop"]')
    await press('app-visit > app-confirm-dialog [data-answer="yes"]')
    expect(router.url).toBe('/visit/visit/finding')
    expect(visit().stoppedAt?.prompt).toBe(3)

    await press('[data-action="more"]')
    expect(router.url).toBe('/visit/visit/hunt')
    expect(visit().stoppedAt).toBeUndefined()
    expect(page().textContent).toContain('שאלה 4 מתוך 10')
  })

  it('opens an unknown stage at the cursor', async () => {
    const visit = aVisit({
      cursor: { stage: 'business', prompt: 0, problem: 0, step: 0, question: '' },
    })

    const router = await open('/visit/visit/nothing', 'ok', visit)

    expect(router.url).toBe('/visit/visit/business')
  })
})
