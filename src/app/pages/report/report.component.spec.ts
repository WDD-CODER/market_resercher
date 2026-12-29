import { TestBed } from '@angular/core/testing'
import { templateFinding } from '@domain/finding'
import { handOff } from '@domain/hand-off'
import { rank } from '@domain/rank'
import { aVisit, theWorkedExample } from '@domain/test-data'
import { Problem } from '@models/visit.model'
import { ReportComponent } from './report.component'

describe('ReportComponent', () => {
  async function render(problem: Partial<Problem> = {}) {
    const base = aVisit({ problems: [theWorkedExample(problem)] })
    const visit = { ...base, finding: templateFinding(rank(base.problems, base.business)) }
    const fixture = TestBed.createComponent(ReportComponent)
    fixture.componentRef.setInput('visit', visit)
    await fixture.whenStable()
    const page = fixture.nativeElement as HTMLElement
    const copy = async () => {
      page.querySelector<HTMLButtonElement>('[data-action="copy"]')!.click()
      await new Promise((resolve) => setTimeout(resolve))
      await fixture.whenStable()
    }
    return { visit, page, copy, text: () => page.textContent!.replace(/\s+/g, ' ') }
  }

  it('shows rounded rows and a total rounded from the exact sum', async () => {
    const { page, text } = await render()

    const total = page.querySelector('tfoot')!.textContent!.replace(/\s+/g, ' ')
    expect(total).toContain('21')
    expect(total).toContain('7.5 עד 12')
    expect(text()).toContain('מעוגלת תמיד כלפי מטה')
  })

  it('holds the ninety days in three stages, the readiness and one mention of AI', async () => {
    const { page, text } = await render()

    expect(text()).toContain('שלושת החודשים הקרובים')
    expect(page.querySelectorAll('.stage').length).toBe(3)
    expect(text()).toContain('מודדים כמה זמן זה לוקח היום')
    expect(text()).toContain('עד כמה אפשר להתחיל')
    expect(text().match(/AI/g)?.length).toBe(1)
  })

  it('leaves the calculation out without numbers', async () => {
    const { page, text } = await render({ casesPerMonth: null })

    expect(page.querySelector('table')).toBeNull()
    expect(text()).not.toContain('איך חישבנו')
  })

  it('brings the wording of an older visit up to date', async () => {
    const base = aVisit({ problems: [theWorkedExample()] })
    const made = templateFinding(rank(base.problems, base.business))!
    const old = { ...made, headline: 'כותרת ישנה', before: 'ישן', after: 'טקסט ישן' }
    const fixture = TestBed.createComponent(ReportComponent)
    fixture.componentRef.setInput('visit', { ...base, finding: old })
    await fixture.whenStable()
    const text = (fixture.nativeElement as HTMLElement).textContent!

    expect(text).toContain(made.headline)
    expect(text).toContain(made.before)
    expect(text).not.toContain('טקסט ישן')
  })

  it('copies the hand-off text and says so', async () => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo()
    const { visit, copy, text } = await render()

    await copy()

    expect(write).toHaveBeenCalledOnceWith(handOff(visit))
    expect(text()).toContain('הועתק')
  })

  it('shows the text selected when the clipboard is refused', async () => {
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new Error('refused'))
    const { visit, page, copy } = await render()

    await copy()

    const field = page.querySelector('textarea')!
    expect(field.value).toBe(handOff(visit))
    expect(field.selectionEnd - field.selectionStart).toBe(field.value.length)
  })
})
