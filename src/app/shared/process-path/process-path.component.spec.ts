import { TestBed } from '@angular/core/testing'
import { ProcessStep } from '@models/visit.model'
import { ProcessPathComponent } from './process-path.component'

function step(id: string, waitMinutes = 0): ProcessStep {
  return {
    id,
    text: 'בירור מחיר מול הספק הקבוע שלנו בטלפון',
    who: '',
    tool: null,
    kind: 'lookup',
    activeMinutes: 10,
    waitMinutes,
    customerWaiting: true,
    lookedFor: '',
    typedTwice: false,
    decision: '',
    group: null,
  }
}

describe('ProcessPathComponent', () => {
  let box: HTMLElement

  function setup(steps: ProcessStep[]) {
    const fixture = TestBed.createComponent(ProcessPathComponent)
    fixture.componentRef.setInput('steps', steps)
    box = document.createElement('div')
    box.dir = 'rtl'
    box.style.inlineSize = '700px'
    box.appendChild(fixture.nativeElement)
    document.body.appendChild(box)
    fixture.detectChanges()
    return fixture.nativeElement as HTMLElement
  }

  afterEach(() => box.remove())

  it('keeps the page width with eight steps', () => {
    const host = setup(Array.from({ length: 8 }, (_, i) => step(`s${i}`, 180)))
    const band = host.querySelector<HTMLElement>('.c-band')!
    expect(box.scrollWidth).toBeLessThanOrEqual(700)
    expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(700)
    expect(band.scrollWidth).toBeGreaterThan(band.clientWidth)
  })

  it('shows no hourglass for a wait of 0', () => {
    const host = setup([step('a', 0), step('b', 59)])
    expect(host.querySelectorAll('[data-drawing="wait"]').length).toBe(0)
  })

  it('draws the hourglass from an hour up and makes only the largest wait big', () => {
    const host = setup([step('a', 60), step('b', 2880)])
    const waits = Array.from(host.querySelectorAll('.wait'))
    expect(waits.map((wait) => wait.querySelector('h2')?.textContent?.trim())).toEqual([
      'שעה המתנה',
      'יומיים המתנה',
    ])
    expect(waits.map((wait) => wait.classList.contains('big'))).toEqual([false, true])
  })

  it('draws the tool picture, or the kind picture without a tool', () => {
    const host = setup([{ ...step('a'), tool: 'whatsapp' }, step('b')])
    const drawn = Array.from(host.querySelectorAll('.step svg')).map((svg) =>
      svg.getAttribute('data-drawing'),
    )
    expect(drawn).toEqual(['message', 'search'])
  })
})
