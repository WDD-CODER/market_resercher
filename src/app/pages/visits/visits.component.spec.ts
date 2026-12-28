import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'
import { SwUpdate } from '@angular/service-worker'
import { AuthService } from '@services/auth.service'
import type { VisitSummary } from '@services/visit-api.service'
import { VisitService } from '@services/visit.service'
import { VisitsComponent } from './visits.component'

const SUMMARY: VisitSummary = {
  id: 'a',
  businessName: 'מזגני הצפון',
  businessKind: 'התקנת מזגנים',
  stage: 'dig',
  updatedAt: new Date().toISOString(),
}

describe('VisitsComponent', () => {
  let visits: jasmine.SpyObj<VisitService>

  beforeEach(() => {
    visits = jasmine.createSpyObj<VisitService>('VisitService', [
      'list',
      'remove',
      'create',
      'deletedElsewhere',
    ])
    visits.list.and.resolveTo([SUMMARY])
    visits.remove.and.resolveTo()
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: VisitService, useValue: visits },
        { provide: AuthService, useValue: {} },
      ],
    })
  })

  async function render() {
    const fixture = TestBed.createComponent(VisitsComponent)
    await fixture.whenStable()
    const page = fixture.nativeElement as HTMLElement
    const press = async (selector: string) => {
      ;(page.querySelector(selector) as HTMLButtonElement).click()
      await fixture.whenStable()
    }
    return { page, press }
  }

  it('says when there are no visits', async () => {
    visits.list.and.resolveTo([])

    const { page } = await render()

    expect(page.textContent).toContain('עוד אין ביקורים')
  })

  it('offers to try again when the list cannot be read', async () => {
    visits.list.and.rejectWith(new Error('down'))
    const { page, press } = await render()
    expect(page.textContent).toContain('לנסות שוב')

    visits.list.and.resolveTo([SUMMARY])
    await press('[data-action="retry"]')

    expect(page.textContent).toContain('מזגני הצפון')
  })

  it('keeps the visit when the delete question is answered no', async () => {
    const { page, press } = await render()

    await press('[data-action="delete"]')
    expect(page.textContent).toContain('למחוק את הביקור של מזגני הצפון? אי אפשר לשחזר.')
    await press('[data-answer="no"]')

    expect(visits.remove).not.toHaveBeenCalled()
    expect(page.querySelectorAll('li').length).toBe(1)
  })

  it('deletes after yes', async () => {
    const { page, press } = await render()

    await press('[data-action="delete"]')
    await press('[data-answer="yes"]')

    expect(visits.remove).toHaveBeenCalledOnceWith('a')
    expect(page.textContent).toContain('עוד אין ביקורים')
  })

  it('continues at the stored stage', async () => {
    const { press } = await render()
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true)

    await press('[data-action="open"]')

    expect(navigate).toHaveBeenCalledOnceWith(['/visit', 'a', 'dig'])
  })

  describe('a newer version of the app', () => {
    let updates: jasmine.SpyObj<SwUpdate>
    let reload: jasmine.Spy

    beforeEach(() => {
      updates = jasmine.createSpyObj<SwUpdate>('SwUpdate', ['checkForUpdate', 'activateUpdate'], {
        isEnabled: true,
      })
      updates.checkForUpdate.and.resolveTo(false)
      updates.activateUpdate.and.resolveTo(true)
      TestBed.overrideProvider(SwUpdate, { useValue: updates })
      reload = spyOn(VisitsComponent.prototype, 'reload')
      spyOnProperty(navigator.serviceWorker, 'controller').and.returnValue({} as ServiceWorker)
    })

    const settle = () => new Promise((resolve) => setTimeout(resolve))

    async function open() {
      const fixture = TestBed.createComponent(VisitsComponent)
      await fixture.whenStable()
      await settle()
      return fixture
    }

    it('is applied when the list opens', async () => {
      await open()

      expect(reload).toHaveBeenCalledTimes(1)
    })

    it('leaves the page alone when it is the newest', async () => {
      updates.activateUpdate.and.resolveTo(false)

      await open()

      expect(reload).not.toHaveBeenCalled()
    })

    it('never reloads once the list was left', async () => {
      let found!: (value: boolean) => void
      updates.checkForUpdate.and.returnValue(new Promise((resolve) => (found = resolve)))
      const fixture = await open()

      fixture.destroy()
      found(true)
      await settle()

      expect(updates.activateUpdate).not.toHaveBeenCalled()
      expect(reload).not.toHaveBeenCalled()
    })
  })
})
