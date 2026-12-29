import { HttpErrorResponse } from '@angular/common/http'
import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { QuestionBankService, SavedQuestion } from '@services/question-bank.service'
import { BankComponent } from './bank.component'

const SAVED: SavedQuestion = {
  _id: 'a',
  question: 'כמה זמן חיכיתם לחלק?',
  title: 'המתנה לחלק',
  choices: [
    { id: 'a1', label: 'יום', drawing: 'day', isProblem: true },
    { id: 'a2', label: 'שבוע', drawing: 'week', isProblem: true },
    { id: 'a3', label: 'מיד', drawing: 'now', isProblem: false },
  ],
  topic: 'המתנה לספק',
  purpose: 'לגלות עיכובים.',
  businessKind: 'מתקיני מזגנים',
  timesUsed: 3,
}

describe('BankComponent', () => {
  let bank: jasmine.SpyObj<QuestionBankService>

  beforeEach(() => {
    bank = jasmine.createSpyObj<QuestionBankService>('QuestionBankService', [
      'list',
      'update',
      'remove',
    ])
    bank.list.and.resolveTo([SAVED])
    bank.update.and.callFake(async (entry) => entry)
    bank.remove.and.resolveTo()
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: QuestionBankService, useValue: bank }],
    })
  })

  async function render() {
    const fixture = TestBed.createComponent(BankComponent)
    await fixture.whenStable()
    const page = fixture.nativeElement as HTMLElement
    const press = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)!.click()
      await fixture.whenStable()
    }
    const type = async (selector: string, value: string) => {
      const field = page.querySelector<HTMLInputElement>(selector)!
      field.value = value
      field.dispatchEvent(new Event('input'))
      await fixture.whenStable()
    }
    return { fixture, page, press, type }
  }

  it('shows a saved question, and search and kind filter it', async () => {
    const { page, type } = await render()
    expect(page.textContent).toContain('מאגר השאלות')
    expect(page.querySelector('article h2')!.textContent).toContain(SAVED.question)
    expect(page.textContent).toContain('היתה בשימוש ב־3 ביקורים')

    await type('[name="search"]', 'אין כזה')
    expect(page.querySelector('article')).toBeNull()

    await type('[name="search"]', 'לחלק')
    await type('[name="kind"]', 'קייטרינג')
    expect(page.querySelector('article')).toBeNull()
  })

  it('saves what was edited', async () => {
    const { page, press, type } = await render()

    await press('[data-action="edit"]')
    await type('[name="businessKind"]', 'טכנאים')
    await press('[type="submit"]')

    expect(bank.update).toHaveBeenCalledOnceWith({ ...SAVED, businessKind: 'טכנאים' })
    expect(page.querySelector('.kind')!.textContent).toContain('טכנאים')
  })

  it('says when the edit is a question that is already saved', async () => {
    bank.update.and.rejectWith(new HttpErrorResponse({ status: 409 }))
    const { page, press } = await render()

    await press('[data-action="edit"]')
    await press('[type="submit"]')

    expect(page.querySelector('[role="alert"]')!.textContent).toContain('כבר שמורה במאגר')
    expect(page.querySelector('form')).not.toBeNull()
  })

  it('asks before deleting', async () => {
    const { fixture, page, press } = await render()

    await press('[data-action="delete"]')
    await press('[data-answer="no"]')
    expect(bank.remove).not.toHaveBeenCalled()

    await press('[data-action="delete"]')
    await press('[data-answer="yes"]')
    await fixture.whenStable()

    expect(bank.remove).toHaveBeenCalledOnceWith('a')
    expect(page.textContent).toContain('עוד אין שאלות שמורות')
  })
})
