import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { AiService, AiSettings } from '@services/ai.service'
import { SettingsComponent } from './settings.component'

const SETTINGS: AiSettings = {
  keyNames: ['MAIN', 'SPARE'],
  activeKey: 'MAIN',
  model: 'claude-opus-5-6',
  models: ['claude-opus-5-6', 'claude-sonnet-5-6'],
  usedToday: 6,
  dailyLimit: 60,
}

describe('SettingsComponent', () => {
  async function render() {
    const ai = jasmine.createSpyObj<AiService>('AiService', ['settings', 'save', 'test'])
    ai.settings.and.resolveTo(SETTINGS)
    ai.save.and.resolveTo()
    ai.test.and.resolveTo({ ok: false, reason: 'bad_key' })
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AiService, useValue: ai }],
    })
    const fixture = TestBed.createComponent(SettingsComponent)
    await fixture.whenStable()
    const page = fixture.nativeElement as HTMLElement
    const press = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)!.click()
      await new Promise((resolve) => setTimeout(resolve))
      await fixture.whenStable()
    }
    return { ai, page, press }
  }

  it('shows the key names, the model and the calls of today', async () => {
    const { page } = await render()

    expect(page.querySelector('[data-key="MAIN"]')!.getAttribute('aria-pressed')).toBe('true')
    expect(page.textContent).toContain('SPARE')
    expect(page.textContent).toContain('היום: 6 מתוך 60 קריאות')
  })

  it('saves a tapped row at once', async () => {
    const { ai, page, press } = await render()

    await press('[data-key=""]')
    await press('[data-model="claude-sonnet-5-6"]')

    expect(ai.save.calls.allArgs()).toEqual([
      [null, 'claude-opus-5-6'],
      [null, 'claude-sonnet-5-6'],
    ])
    expect(page.querySelector('[data-key=""]')!.getAttribute('aria-pressed')).toBe('true')
  })

  it('says why a test failed', async () => {
    const { page, press } = await render()

    await press('[data-action="test"]')

    expect(page.textContent).toContain('המפתח לא התקבל')
  })
})
