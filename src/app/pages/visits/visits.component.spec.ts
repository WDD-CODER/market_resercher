import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'
import { AuthService } from '@services/auth.service'
import type { VisitSummary } from '@services/visit-api.service'
import { VisitService } from '@services/visit.service'
import { AppUpdateService } from './app-update.service'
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

  it('applies a new version of the app when the list opens, and not after it was left', async () => {
    const apply = spyOn(TestBed.inject(AppUpdateService), 'apply').and.resolveTo()

    const fixture = TestBed.createComponent(VisitsComponent)
    await fixture.whenStable()

    expect(apply).toHaveBeenCalledTimes(1)
    const stillOnList = apply.calls.mostRecent().args[0]
    expect(stillOnList()).toBeTrue()
    fixture.destroy()
    expect(stillOnList()).toBeFalse()
  })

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
})
