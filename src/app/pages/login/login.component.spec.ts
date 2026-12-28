import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { AUTH_URL } from '@services/auth.service'
import { LoginComponent } from './login.component'

describe('LoginComponent', () => {
  async function signIn(status: number) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: LoginComponent },
          { path: '', children: [] },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    })
    const harness = await RouterTestingHarness.create('/login')
    const page = harness.routeNativeElement as HTMLElement
    const input = page.querySelector('input') as HTMLInputElement
    input.value = '111111'
    input.dispatchEvent(new Event('input'))
    harness.detectChanges()
    ;(page.querySelector('button[type="submit"]') as HTMLButtonElement).click()

    const request = TestBed.inject(HttpTestingController).expectOne(`${AUTH_URL}/login`)
    if (status === 200) request.flush({ accessToken: 'token' })
    else request.flush({}, { status, statusText: 'refused' })
    await harness.fixture.whenStable()
    harness.detectChanges()
    return page
  }

  it('a wrong passcode shows הקוד לא נכון and stays on the page', async () => {
    const page = await signIn(401)

    expect(page.textContent).toContain('הקוד לא נכון')
    expect(TestBed.inject(Router).url).toBe('/login')
  })

  it('a locked sign-in says to wait', async () => {
    const page = await signIn(429)

    expect(page.textContent).toContain('יותר מדי ניסיונות')
  })

  it('the right passcode opens the visits list', async () => {
    await signIn(200)

    expect(TestBed.inject(Router).url).toBe('/')
  })
})
