import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { HELP, HELP_LIMIT } from '@content/help'
import { HelpComponent } from './help.component'

@Component({
  imports: [HelpComponent],
  template: `
    <app-help key="question.ai"><h1>שאלה</h1></app-help>
    <app-help key="hunt.times" [replay]="true" (again)="again = again + 1" />
    <p>מחוץ לעזרה</p>
  `,
})
class HostComponent {
  again = 0
}

describe('HelpComponent', () => {
  let fixture: ComponentFixture<HostComponent>
  let page: HTMLElement

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent)
    page = fixture.nativeElement as HTMLElement
    document.body.appendChild(page)
    await fixture.whenStable()
  })

  afterEach(() => page.remove())

  const buttons = () => page.querySelectorAll<HTMLButtonElement>('button[data-help]')
  const texts = () => page.querySelectorAll<HTMLElement>('[popover]')
  const shown = () => page.querySelectorAll('[popover]:popover-open')
  async function press(element: HTMLElement) {
    element.click()
    await new Promise((resolve) => setTimeout(resolve))
    await fixture.whenStable()
  }

  it('opens and closes by the same button, linked to its text', async () => {
    const button = buttons()[0]
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(button.getAttribute('aria-controls')).toBe(texts()[0].id)

    await press(button)

    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(texts()[0].textContent).toContain(HELP['question.ai'][0])

    await press(button)

    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(shown().length).toBe(0)
  })

  it('one help at a time', async () => {
    await press(buttons()[0])
    await press(buttons()[1])

    expect(shown().length).toBe(1)
    expect(buttons()[0].getAttribute('aria-expanded')).toBe('false')
    expect(buttons()[1].getAttribute('aria-expanded')).toBe('true')
  })

  it('Escape closes and returns the focus', async () => {
    await press(buttons()[1])
    const inside = page.querySelector<HTMLButtonElement>('[data-action="replay"]')!
    inside.focus()

    inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await fixture.whenStable()

    expect(shown().length).toBe(0)
    expect(document.activeElement).toBe(buttons()[1])
  })

  it('closes on a press elsewhere', async () => {
    await press(buttons()[0])

    await press(page.querySelector<HTMLElement>(':scope > p')!)

    expect(shown().length).toBe(0)
  })

  it('asks for the guide again', async () => {
    await press(buttons()[1])
    await press(page.querySelector<HTMLButtonElement>('[data-action="replay"]')!)

    expect(fixture.componentInstance.again).toBe(1)
    expect(shown().length).toBe(0)
  })

  it('every help key has a text within the limit', () => {
    for (const [key, lines] of Object.entries(HELP)) {
      expect(lines.length).withContext(key).toBeGreaterThan(0)
      expect(lines.length).withContext(key).toBeLessThanOrEqual(2)
      for (const line of lines) {
        expect(line.trim().length).withContext(key).toBeGreaterThan(0)
        expect(line.length).withContext(key).toBeLessThanOrEqual(HELP_LIMIT)
      }
    }
  })
})
