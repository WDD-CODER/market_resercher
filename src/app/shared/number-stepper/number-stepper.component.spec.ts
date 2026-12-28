import { TestBed } from '@angular/core/testing'
import { NumberStepperComponent } from './number-stepper.component'

describe('NumberStepperComponent', () => {
  it('counts up and down and never below 0', () => {
    const fixture = TestBed.createComponent(NumberStepperComponent)
    fixture.detectChanges()
    const [less, more] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    )
    more.click()
    more.click()
    less.click()
    expect(fixture.componentInstance.value()).toBe(1)
    less.click()
    less.click()
    expect(fixture.componentInstance.value()).toBe(0)
  })
})
