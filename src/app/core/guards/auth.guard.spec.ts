import { TestBed } from '@angular/core/testing'
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  convertToParamMap,
  provideRouter,
} from '@angular/router'
import { AuthService } from '../services/auth.service'
import { authGuard } from './auth.guard'

describe('authGuard', () => {
  let restored: 'signed-in' | 'signed-out' | 'offline'

  beforeEach(() => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { token: () => null, restore: async () => restored } },
      ],
    })
  })

  afterEach(() => localStorage.clear())

  const run = async (params: Record<string, string>) => {
    const route = { paramMap: convertToParamMap(params) } as ActivatedRouteSnapshot
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(route, {} as RouterStateSnapshot),
    )
    return String(result)
  }

  it('opens login on a real 401 and keeps the copy', async () => {
    localStorage.setItem('visit:a', '{}')
    restored = 'signed-out'
    expect(await run({ id: 'a' })).toBe('/login')
    expect(localStorage.getItem('visit:a')).toBe('{}')
  })

  it('offline, opens a visit that has a local copy and no other', async () => {
    localStorage.setItem('visit:a', '{"sent":true}')
    restored = 'offline'
    expect(await run({ id: 'a' })).toBe('true')
    expect(await run({ id: 'b' })).toBe('/')
    expect(await run({})).toBe('true')
  })
})
