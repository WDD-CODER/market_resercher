import { TestBed } from '@angular/core/testing'
import { VisitHeaderComponent } from './visit-header.component'

describe('VisitHeaderComponent', () => {
  it('shows the name, the progress and the save state', () => {
    const fixture = TestBed.createComponent(VisitHeaderComponent)
    fixture.componentRef.setInput('name', 'מזגני הצפון')
    fixture.componentRef.setInput('done', 2)
    fixture.componentRef.setInput('saveState', 'offline')
    fixture.detectChanges()
    const host = fixture.nativeElement as HTMLElement
    expect(host.querySelector('strong')?.textContent).toContain('מזגני הצפון')
    expect(host.querySelectorAll('.done').length).toBe(2)
    expect(host.textContent).toContain('נשמר בטאבלט')
  })
})
