import { TestBed } from '@angular/core/testing'
import { AnswerTilesComponent } from './answer-tiles.component'

describe('AnswerTilesComponent', () => {
  let host: HTMLElement

  function setup() {
    const fixture = TestBed.createComponent(AnswerTilesComponent)
    fixture.componentRef.setInput('options', [
      { id: 'a', label: 'כן', drawing: 'yes' },
      { id: 'b', label: 'לא', drawing: 'no' },
      { id: 'c', label: 'אחר', drawing: 'other' },
    ])
    host = fixture.nativeElement as HTMLElement
    host.dir = 'rtl'
    document.body.appendChild(host)
    fixture.detectChanges()
    const tiles = () => Array.from(host.querySelectorAll<HTMLButtonElement>('[role="radio"]'))
    const press = (index: number, key: string) => {
      tiles()[index].dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      fixture.detectChanges()
    }
    const checked = () => tiles().map((tile) => tile.getAttribute('aria-checked'))
    return { fixture, tiles, press, checked }
  }

  afterEach(() => host.remove())

  it('marks the chosen tile', () => {
    const { fixture, tiles, checked } = setup()
    tiles()[1].click()
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toBe('b')
    expect(checked()).toEqual(['false', 'true', 'false'])
  })

  it('moves with the arrow keys and marks the chosen tile', () => {
    const { fixture, tiles, press, checked } = setup()
    press(0, 'ArrowLeft')
    expect(fixture.componentInstance.value()).toBe('b')
    expect(document.activeElement).toBe(tiles()[1])
    expect(checked()).toEqual(['false', 'true', 'false'])
    press(1, 'ArrowRight')
    press(0, 'ArrowRight')
    expect(fixture.componentInstance.value()).toBe('c')
    expect(tiles().map((tile) => tile.tabIndex)).toEqual([-1, -1, 0])
  })
})
