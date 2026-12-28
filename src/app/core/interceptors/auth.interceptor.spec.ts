import { TestBed } from '@angular/core/testing'
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { Router, provideRouter } from '@angular/router'
import { firstValueFrom } from 'rxjs'
import { environment } from '../../../environments/environment'
import { authInterceptor } from './auth.interceptor'

describe('authInterceptor', () => {
  const url = `${environment.apiUrl}/api/v1/visits`
  let client: HttpClient
  let http: HttpTestingController
  const settle = () => new Promise((resolve) => setTimeout(resolve))

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    })
    client = TestBed.inject(HttpClient)
    http = TestBed.inject(HttpTestingController)
  })

  const get = () =>
    firstValueFrom(client.get(url)).catch((error: HttpErrorResponse) => error.status)
  const refuse = async () => {
    http.expectOne(url).flush({}, { status: 401, statusText: 'x' })
    await settle()
    return http.expectOne((r) => r.url.endsWith('/auth/refresh'))
  }

  it('refreshes once on a 401 and repeats the request with the new token', async () => {
    const result = get()
    const refresh = await refuse()
    refresh.flush({ accessToken: 'new' })
    await settle()
    const repeat = http.expectOne(url)
    expect(repeat.request.headers.get('Authorization')).toBe('Bearer new')
    repeat.flush([])
    expect(await result).toEqual([])
  })

  it('opens login when the refresh is refused', async () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true)
    const result = get()
    const refresh = await refuse()
    refresh.flush({}, { status: 401, statusText: 'x' })
    expect(await result).toBe(401)
    expect(navigate).toHaveBeenCalledWith('/login')
  })

  it('reports no network, not a 401, when the refresh cannot be sent', async () => {
    const result = get()
    const refresh = await refuse()
    refresh.error(new ProgressEvent('error'))
    expect(await result).toBe(0)
  })
})
