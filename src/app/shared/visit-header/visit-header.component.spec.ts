import { TestBed } from '@angular/core/testing'
import { VisitHeaderComponent } from './visit-header.component'

describe('VisitHeaderComponent', () => {
  it('shows the name and the save state', () => {
    const fixture = TestBed.createComponent(VisitHeaderComponent)
    fixture.componentRef.setInput('name', 'מזגני הצפון')
    fixture.componentRef.setInput('saveState', 'offline')
    fixture.detectChanges()
    const host = fixture.nativeElement as HTMLElement
    expect(host.querySelector('strong')?.textContent).toContain('מזגני הצפון')
    expect(host.textContent).toContain('נשמר בטאבלט')
  })

  it('shows "N of M" of a part with a bar', () => {
    const fixture = TestBed.createComponent(VisitHeaderComponent)
    fixture.componentRef.setInput('name', 'מזגני הצפון')
    fixture.componentRef.setInput('progress', { part: 'know', now: 2, total: 6 })
    fixture.detectChanges()
    const host = fixture.nativeElement as HTMLElement
    expect(host.textContent).toContain('היכרות 2 מתוך 6')
    expect(host.querySelector<HTMLElement>('.track span')!.style.inlineSize).toContain('33')
  })
})
