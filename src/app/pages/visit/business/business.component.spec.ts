import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { aBusiness, aVisit } from '@domain/test-data'
import { Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { BusinessComponent } from './business.component'

describe('BusinessComponent', () => {
  async function render(visit: Visit) {
    const current = signal(visit)
    TestBed.configureTestingModule({
      providers: [
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
      ],
    })
    const fixture = TestBed.createComponent(BusinessComponent)
    const show = async () => {
      fixture.componentRef.setInput('visit', current())
      await fixture.whenStable()
    }
    await show()
    const page = fixture.nativeElement as HTMLElement
    const type = async (name: string, value: string) => {
      const input = page.querySelector(`[name="${name}"]`) as HTMLInputElement
      input.value = value
      input.dispatchEvent(new Event('input'))
      await show()
      return input
    }
    const start = () => page.querySelector('[type="submit"]') as HTMLButtonElement
    return { current, type, start }
  }

  it('starts only with a description, and takes the general questions', async () => {
    const { current, type, start } = await render(aVisit({ business: aBusiness({ kind: '' }) }))
    expect(start().disabled).toBeTrue()

    await type('kind', 'מאפייה')
    start().click()

    expect(current().prompts.length).toBe(10)
  })

  it('takes digits and commas, and stores null for an empty number', async () => {
    const { current, type } = await render(aVisit())

    const input = await type('averageSale', '1,8a00')
    expect(input.value).toBe('1,800')
    expect(current().business.averageSale).toBe(1800)

    await type('averageSale', '')
    expect(current().business.averageSale).toBeNull()
  })
})
