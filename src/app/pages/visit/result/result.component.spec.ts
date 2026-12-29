import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { VisitService } from '@services/visit.service'
import { aResult, aTalk, aTalkVisit, anEntry, visitStore } from '../talk/talk.testing'
import { ResultComponent } from './result.component'

describe('ResultComponent', () => {
  it('the result copies the ready text', async () => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo()
    const visit = aTalkVisit(aTalk({ entries: [anEntry({ note: 'א' })], result: aResult() }))
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: VisitService, useValue: visitStore(visit) },
      ],
    })
    const fixture = TestBed.createComponent(ResultComponent)
    fixture.componentRef.setInput('visit', visit)
    fixture.detectChanges()

    const page = fixture.nativeElement as HTMLElement
    page.querySelector<HTMLButtonElement>('[data-action="copy-ready"]')!.click()
    await new Promise((resolve) => setTimeout(resolve))

    expect(write).toHaveBeenCalledOnceWith(aResult().readyNow.content)
    TestBed.inject(HttpTestingController).expectNone(() => true)
  })
})
