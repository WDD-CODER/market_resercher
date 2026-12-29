import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { aTalk, aTalkVisit, anEntry } from '../../pages/visit/talk/talk.testing'
import { InterviewService } from './interview.service'

describe('InterviewService', () => {
  it('a draft that failed ahead is tried once more for the result', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    const service = TestBed.inject(InterviewService)
    const http = TestBed.inject(HttpTestingController)
    const request = (path: string) => http.expectOne((made) => made.url.endsWith(path))
    const down = { status: 503, statusText: 'down' }
    const settle = () => new Promise((resolve) => setTimeout(resolve))
    const visit = aTalkVisit(aTalk({ entries: [anEntry({ note: 'א' })], round: 4 }))

    service.prepare(visit)
    request('/draft').flush('', down)
    const result = service.result(visit)
    await settle()
    request('/draft').flush('', down)

    expect(await result).toBeNull()
    http.verify()
  })
})
