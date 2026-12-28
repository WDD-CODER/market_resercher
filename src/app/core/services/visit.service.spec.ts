import { TestBed } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing'
import { provideRouter } from '@angular/router'
import { aVisit } from '../domain/test-data'
import { Visit } from '../models/visit.model'
import { VisitService } from './visit.service'

interface Body {
  visit: Visit
  baseRevision: number
  mutationId: string
}

describe('VisitService', () => {
  let service: VisitService
  let http: HttpTestingController

  const setUp = () => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    })
    service = TestBed.inject(VisitService)
    http = TestBed.inject(HttpTestingController)
  }

  /** Lets the promises behind a reply run; timers are the fake clock's. */
  const settle = async () => {
    for (let i = 0; i < 20; i++) await Promise.resolve()
  }
  const wait = async (ms: number) => {
    jasmine.clock().tick(ms)
    await settle()
  }
  const puts = () => http.match((r) => r.method === 'PUT')
  const onePut = () => {
    const found = puts()
    expect(found.length).toBe(1)
    return found[0]
  }
  const body = (request: TestRequest) => request.request.body as Body
  const saved = async (request: TestRequest, revision: number) => {
    request.flush({ revision, updatedAt: 'now' })
    await settle()
  }
  const refused = async (request: TestRequest, status: number, reply: object = {}) => {
    request.flush(reply, { status, statusText: 'x' })
    await settle()
  }
  const lost = async (request: TestRequest) => {
    request.error(new ProgressEvent('error'))
    await settle()
  }
  const open = async () => {
    const done = service.open('visit')
    http.expectOne((r) => r.method === 'GET').flush(aVisit())
    await done
  }
  const answer = (name: string) =>
    service.update((v) => ({ ...v, business: { ...v.business, name } }))
  const copy = () => JSON.parse(localStorage.getItem('visit:visit') ?? 'null')

  beforeEach(() => {
    localStorage.clear()
    jasmine.clock().install()
    setUp()
  })

  afterEach(() => {
    TestBed.resetTestingModule()
    jasmine.clock().uninstall()
    localStorage.clear()
  })

  it('writes the copy in the same call and sends 400 ms later', async () => {
    await open()
    answer('a')
    expect(copy().visit.business.name).toBe('a')
    expect(copy().baseRevision).toBe(1)
    expect(copy().mutationId).toBeTruthy()
    expect(service.saveState()).toBe('saving')
    await wait(399)
    expect(puts().length).toBe(0)
    await wait(1)
    await saved(onePut(), 2)
    expect(service.saveState()).toBe('saved')
  })

  it('a lost reply is retried with the same mutationId', async () => {
    await open()
    answer('a')
    await wait(400)
    const first = onePut()
    await lost(first)
    expect(service.saveState()).toBe('offline')
    answer('b')
    await wait(2000)
    const retry = onePut()
    expect(body(retry).mutationId).toBe(body(first).mutationId)
    expect(body(retry).visit.business.name).toBe('a')
    await saved(retry, 2)
    expect(service.conflict()).toBeNull()
    await wait(400)
    const next = onePut()
    expect(body(next).baseRevision).toBe(2)
    expect(body(next).visit.business.name).toBe('b')
  })

  it('retries after 2, 5, 15, then every 30 seconds, and at once when online', async () => {
    await open()
    answer('a')
    await wait(400)
    await lost(onePut())
    for (const delay of [2000, 5000, 15000, 30000, 30000]) {
      await wait(delay - 1)
      expect(puts().length).toBe(0)
      await wait(1)
      await lost(onePut())
    }
    window.dispatchEvent(new Event('online'))
    await settle()
    await saved(onePut(), 2)
    expect(service.saveState()).toBe('saved')
  })

  it('three quick answers end in the last one being saved', async () => {
    await open()
    answer('a')
    await wait(400)
    const first = onePut()
    answer('b')
    answer('c')
    await wait(400)
    expect(puts().length).toBe(0)
    await saved(first, 2)
    await wait(400)
    const second = onePut()
    expect(body(second).visit.business.name).toBe('c')
    expect(body(second).baseRevision).toBe(2)
    await saved(second, 3)
    expect(copy().sent).toBeTrue()
    expect(service.visit()?.revision).toBe(3)
  })

  it('offline answers survive a new service instance', async () => {
    await open()
    answer('a')
    await wait(400)
    const first = onePut()
    await lost(first)
    setUp()
    await service.open('visit')
    expect(service.visit()?.business.name).toBe('a')
    await wait(0)
    expect(body(onePut()).mutationId).toBe(body(first).mutationId)
  })

  it('409 does not overwrite until a choice is made', async () => {
    await open()
    answer('mine')
    await wait(400)
    await refused(onePut(), 409, { current: aVisit({ revision: 5 }) })
    expect(service.conflict()?.revision).toBe(5)
    answer('mine too')
    await wait(60000)
    window.dispatchEvent(new Event('online'))
    await settle()
    expect(puts().length).toBe(0)
    expect(copy().visit.business.name).toBe('mine too')

    service.keepMine()
    await settle()
    const kept = onePut()
    expect(body(kept).baseRevision).toBe(5)
    expect(body(kept).visit.business.name).toBe('mine too')
    expect(service.conflict()).toBeNull()
  })

  it('takeTheirs replaces the answers with the other ones and sends nothing', async () => {
    await open()
    answer('mine')
    await wait(400)
    const theirs = aVisit({ revision: 5 })
    await refused(onePut(), 409, { current: theirs })
    service.takeTheirs()
    await wait(60000)
    expect(puts().length).toBe(0)
    expect(service.visit()).toEqual(theirs)
    expect(copy().sent).toBeTrue()
    expect(service.saveState()).toBe('saved')
  })

  it('an older tab does not overwrite the unsent copy of a newer one', async () => {
    await open()
    const newer = {
      visit: aVisit({ lang: 'en' }),
      baseRevision: 1,
      mutationId: 'other-tab',
      sent: false,
    }
    localStorage.setItem('visit:visit', JSON.stringify(newer))
    answer('old tab')
    expect(copy()).toEqual(newer)
    expect(service.conflict()?.lang).toBe('en')
    await wait(60000)
    expect(puts().length).toBe(0)
  })

  it('a refused save is not sent again; the next change is', async () => {
    await open()
    answer('too long')
    await wait(400)
    const first = onePut()
    await refused(first, 400)
    expect(service.saveState()).toBe('offline')
    await wait(60000)
    expect(puts().length).toBe(0)

    answer('short')
    await wait(400)
    const next = onePut()
    expect(body(next).visit.business.name).toBe('short')
    expect(body(next).mutationId).not.toBe(body(first).mutationId)
    await saved(next, 2)
    expect(service.saveState()).toBe('saved')
  })

  it('a change made while a refused save was on its way is sent', async () => {
    await open()
    answer('too long')
    await wait(400)
    const first = onePut()
    answer('short')
    await refused(first, 413)
    await wait(400)
    expect(body(onePut()).visit.business.name).toBe('short')
  })

  it('the copy is removed after close when all is sent, and kept when not', async () => {
    await open()
    answer('a')
    await wait(400)
    await saved(onePut(), 2)
    service.close()
    expect(copy()).toBeNull()

    await open()
    answer('b')
    service.close()
    expect(copy().visit.business.name).toBe('b')
    expect(service.visit()).toBeNull()
    await wait(400)
    await saved(onePut(), 2)
    expect(copy()).toBeNull()
  })

  it('forgets a visit that was deleted elsewhere', async () => {
    await open()
    answer('a')
    await wait(400)
    await refused(onePut(), 404)
    expect(service.visit()).toBeNull()
    expect(service.deletedElsewhere()).toBeTrue()
    expect(copy()).toBeNull()
  })

  it('creates a visit only with a connection', async () => {
    const failed = service.create()
    await lost(onePut())
    expect(await failed).toBeNull()

    const made = service.create()
    const request = onePut()
    expect(body(request).baseRevision).toBe(0)
    await saved(request, 1)
    expect((await made)?.revision).toBe(1)
    expect(service.visit()?.cursor.stage).toBe('business')
  })
})
