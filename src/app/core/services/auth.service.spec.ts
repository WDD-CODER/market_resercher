import { TestBed } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { AuthService } from './auth.service'

describe('AuthService', () => {
  let auth: AuthService
  let http: HttpTestingController

  const reply = (url: string, status: number, body: object = {}) => {
    const request = http.expectOne((r) => r.url.endsWith(url))
    if (status === 0) request.error(new ProgressEvent('error'))
    else request.flush(body, { status, statusText: 'x' })
  }
  const keepCopy = (sent: boolean) => {
    localStorage.setItem(
      'visit:a',
      JSON.stringify({ visit: {}, baseRevision: 1, mutationId: 'm', sent }),
    )
  }

  beforeEach(() => {
    localStorage.clear()
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    auth = TestBed.inject(AuthService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => localStorage.clear())

  it('keeps the access token in memory only', async () => {
    const result = auth.login('1234')
    reply('/auth/login', 200, { accessToken: 'secret-token' })
    expect(await result).toBe('ok')
    expect(auth.token()).toBe('secret-token')
    expect(
      JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }),
    ).not.toContain('secret-token')
  })

  it('tells a wrong passcode, a lock and no network apart', async () => {
    for (const [status, expected] of [
      [401, 'wrong'],
      [429, 'locked'],
      [0, 'offline'],
    ] as const) {
      const result = auth.login('1234')
      reply('/auth/login', status)
      expect(await result).toBe(expected)
    }
  })

  it('a failed refresh without network is offline, not signed-out', async () => {
    const offline = auth.restore()
    reply('/auth/refresh', 0)
    expect(await offline).toBe('offline')

    const refused = auth.restore()
    reply('/auth/refresh', 401)
    expect(await refused).toBe('signed-out')
  })

  it('refuses to sign out while answers are unsent', async () => {
    keepCopy(false)
    expect(await auth.logout()).toBe('unsent')
    http.expectNone((r) => r.url.endsWith('/auth/logout'))
  })

  it('signs out and clears the sent copies', async () => {
    keepCopy(true)
    const result = auth.logout()
    reply('/auth/logout', 204)
    expect(await result).toBe('ok')
    expect(localStorage.getItem('visit:a')).toBeNull()
  })
})
