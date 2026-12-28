import { TestBed } from '@angular/core/testing'
import { TranslatePipe } from './translate.pipe'

describe('TranslatePipe', () => {
  const pipe = () => TestBed.runInInjectionContext(() => new TranslatePipe())

  it('fills {name}', () => {
    expect(pipe().transform('wait.hours', { n: 3 })).toBe('3 שעות')
  })

  it('returns a text without places as it is', () => {
    expect(pipe().transform('header.saved')).toBe('נשמר')
  })
})
