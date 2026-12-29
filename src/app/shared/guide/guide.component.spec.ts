import { TestBed } from '@angular/core/testing'
import { GuideComponent, GuidePart, SEEN_KEY } from './guide.component'

describe('GuideComponent', () => {
  let pages: HTMLElement[] = []

  beforeEach(() => localStorage.removeItem(SEEN_KEY))

  afterEach(() => {
    pages.forEach((page) => page.remove())
    pages = []
    localStorage.removeItem(SEEN_KEY)
  })

  async function render(part: GuidePart) {
    const fixture = TestBed.createComponent(GuideComponent)
    fixture.componentRef.setInput('part', part)
    const page = fixture.nativeElement as HTMLElement
    pages.push(page)
    document.body.appendChild(page)
    await fixture.whenStable()
    const dialog = page.querySelector('dialog')!
    const press = async (name: string) => {
      page.querySelector<HTMLButtonElement>(`[data-guide="${name}"]`)!.click()
      await fixture.whenStable()
    }
    return { fixture, page, dialog, press }
  }

  it('the guide shows once per part', async () => {
    const first = await render('ask')
    expect(first.dialog.open).toBeTrue()
    expect(first.page.textContent).toContain('הסבר 1 מתוך 3')
    await first.press('skip')
    expect(first.dialog.open).toBeFalse()

    expect((await render('ask')).dialog.open).toBeFalse()
    expect((await render('check')).dialog.open).toBeTrue()
  })

  it('goes through the cards and can be opened again', async () => {
    const { fixture, page, dialog, press } = await render('ask')

    await press('next')
    expect(page.textContent).toContain('הסבר 2 מתוך 3')
    await press('next')
    await press('next')
    expect(dialog.open).toBeFalse()

    fixture.componentInstance.show()
    await fixture.whenStable()
    expect(dialog.open).toBeTrue()
    expect(page.textContent).toContain('הסבר 1 מתוך 3')
  })

  it('says the questions were built for the business only when they were', async () => {
    const claim = 'שנבנו לעסק'
    const { fixture, page } = await render('ask')
    expect(page.textContent).toContain(claim)

    fixture.componentRef.setInput('general', true)
    await fixture.whenStable()
    expect(page.textContent).toContain('יש 10 שאלות קצרות.')
    expect(page.textContent).not.toContain(claim)
  })

  it('blocked storage does not break the page', async () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked')
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked')

    const { dialog, press } = await render('know')
    expect(dialog.open).toBeTrue()
    await press('skip')

    expect(dialog.open).toBeFalse()
    expect((await render('know')).dialog.open).toBeFalse()
  })
})
