import { Component, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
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

  it('opens an unknown stage at the cursor', async () => {
    const visit = aVisit({
      cursor: { stage: 'business', prompt: 0, problem: 0, step: 0, question: '' },
    })

    const router = await open('/visit/visit/nothing', 'ok', visit)

    expect(router.url).toBe('/visit/visit/business')
  })
})
