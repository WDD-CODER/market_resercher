import { provideHttpClient } from '@angular/common/http'
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { AuthService } from '@services/auth.service'
import { App } from './app'
import { routes } from './app.routes'

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        { provide: AuthService, useValue: { token: () => 'token' } },
      ],
    }).compileComponents()
  })

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App)
    expect(fixture.componentInstance).toBeTruthy()
  })

  it('sends an unknown address to the visits list', async () => {
    await RouterTestingHarness.create('/no/such/page')

    expect(TestBed.inject(Router).url).toBe('/')
  })
})
