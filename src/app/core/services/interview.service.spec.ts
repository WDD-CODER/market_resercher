import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { aResult, aTalk, aTalkVisit, anEntry } from '../../pages/visit/talk/talk.testing'
import { InterviewService } from './interview.service'

describe('InterviewService', () => {
  const down = { status: 503, statusText: 'down' }
  const settle = () => new Promise((resolve) => setTimeout(resolve))
  const visit = aTalkVisit(aTalk({ entries: [anEntry({ note: 'א' })], round: 4 }))
  let service: InterviewService
  let http: HttpTestingController
  const request = (path: string) => http.expectOne((made) => made.url.endsWith(path))

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    service = TestBed.inject(InterviewService)
    http = TestBed.inject(HttpTestingController)
  })

  it('a draft that failed ahead is tried once more for the result', async () => {
    service.prepare(visit)
    request('/draft').flush('', down)
    await settle()

    const result = service.result(visit)
    await settle()
    request('/draft').flush(aResult())
    await settle()
    request('/result').flush(aResult())

    expect(await result).toEqual(aResult())
  })

  it('a draft that fails when the result is asked for is not repeated', async () => {
    const result = service.result(visit)
    request('/draft').flush('', down)

    expect(await result).toBeNull()
    http.verify()
  })
})
