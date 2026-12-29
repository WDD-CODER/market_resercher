import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { templateFinding } from '@domain/finding'
import { rank } from '@domain/rank'
import { aBusiness, aVisit, anAnswer, theWorkedExample } from '@domain/test-data'
import { Business, Problem, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { FindingComponent } from './finding.component'

describe('FindingComponent', () => {
  async function render(business: Partial<Business> = {}, problem: Partial<Problem> = {}) {
    const base = aVisit({
      business: aBusiness(business),
      problems: [theWorkedExample(problem)],
      prompts: HUNT_PROMPTS,
      hunt: [anAnswer({ promptId: 'slow-reply' })],
    })
    const current = signal<Visit>({
      ...base,
      finding: templateFinding(rank(base.problems, base.business)),
    })
    TestBed.configureTestingModule({
      providers: [
        {
          provide: VisitService,
          useValue: { update: (change: (v: Visit) => Visit) => current.update(change) },
        },
      ],
    })
    const fixture = TestBed.createComponent(FindingComponent)
    fixture.componentRef.setInput('visit', current())
    await fixture.whenStable()
    const page = fixture.nativeElement as HTMLElement
    return { current, fixture, page, text: () => page.textContent!.replace(/\s+/g, ' ') }
  }

  it('shows the estimate, the money at stake and the runner-up not checked', async () => {
    const { text } = await render()

    expect(text()).toContain('הערכה')
    expect(text()).toContain('7.5 עד 12 שעות')
    expect(text()).toContain('900 עד 1,500 שקלים')
    expect(text()).toContain('זמן שמתפנה הוא לא תמיד כסף שנחסך')
    expect(text()).toContain('3,600 שקלים')
    expect(text()).toContain('לקוחות שמחכים לתשובה (עוד לא נבדק)')
  })

  it('says which solution fits and how ready the owner is', async () => {
    const { text } = await render()

    expect(text()).toContain('איזה פתרון מתאים')
    expect(text()).toContain('אוטומציה מלאה')
    expect(text()).toContain('עד כמה אפשר להתחיל')
    expect(text()).toContain('לבדיקה בשלב האפיון')
  })

  it('says the approval of a reminder once', async () => {
    const { page } = await render()

    const card = page.querySelector('[data-card="solution"]')!.textContent!
    expect(card.split('מאשרים').length - 1).toBeLessThanOrEqual(1)
  })

  it('leaves out money without an hourly cost, and shows customers without a sale', async () => {
    const { text } = await render({ hourlyCost: null, averageSale: null })

    expect(text()).not.toContain('שקלים')
    expect(text()).toContain('2 לקוחות')
  })

  it('leaves out the boxes without losses and without numbers', async () => {
    const { page, text } = await render({}, { lossesLastMonth: null, casesPerMonth: null })

    expect(text()).not.toContain('על הכף')
    expect(text()).not.toContain('אפשר לחסוך')
    expect(page.querySelectorAll('.figures article').length).toBe(2)
  })

  it('says what is missing after a stopped check', async () => {
    const { text, current, fixture } = await render({}, { casesPerMonth: null })

    current.update((visit) => ({ ...visit, finding: { ...visit.finding!, partial: true } }))
    fixture.componentRef.setInput('visit', current())
    await fixture.whenStable()

    expect(text()).toContain('לא צוין')
  })

  it('opens the calculation in a dialog', async () => {
    const { page } = await render()

    page.querySelector<HTMLButtonElement>('[data-action="how"]')!.click()

    const dialog = page.querySelector('dialog')!
    expect(dialog.open).toBeTrue()
    expect(dialog.querySelector('tfoot')!.textContent).toContain('7.5 עד 12')
    dialog.close()
  })

  it('stores the agreed date without counting it as an edit', async () => {
    const { current, page } = await render()
    const field = page.querySelector<HTMLInputElement>('[name="meeting"]')!

    field.value = '2027-01-03T11:00'
    field.dispatchEvent(new Event('change'))

    expect(current().finding?.nextMeeting).toBe('2027-01-03T11:00')
    expect(current().finding?.edited).toBeFalse()
  })
})
