import { TestBed } from '@angular/core/testing'
import { BackdropComponent } from './backdrop.component'

describe('BackdropComponent', () => {
  it('draws the two sides behind the page, out of reach', () => {
    const fixture = TestBed.createComponent(BackdropComponent)
    fixture.detectChanges()
    const host = fixture.nativeElement as HTMLElement

    expect(host.querySelectorAll('svg').length).toBe(2)
    expect(host.querySelectorAll('path').length).toBe(16)
    expect(host.getAttribute('aria-hidden')).toBe('true')
  })
})
