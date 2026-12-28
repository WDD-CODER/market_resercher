import { TestBed } from '@angular/core/testing'
import { DRAWING_IDS } from '@models/visit.model'
import { DrawingComponent } from './drawing.component'

describe('DrawingComponent', () => {
  function draw(id: string) {
    const fixture = TestBed.createComponent(DrawingComponent)
    fixture.componentRef.setInput('id', id)
    fixture.detectChanges()
    return (fixture.nativeElement as HTMLElement).querySelector('svg')!
  }

  it('has an svg picture for each of the 30 ids', () => {
    expect(DRAWING_IDS.length).toBe(30)
    for (const id of DRAWING_IDS) {
      const svg = draw(id)
      expect(svg.getAttribute('data-drawing')).toBe(id)
      expect(svg.firstElementChild?.namespaceURI).withContext(id).toBe('http://www.w3.org/2000/svg')
    }
  })

  it('draws "other" for an unknown id', () => {
    const svg = draw('rocket')
    expect(svg.getAttribute('data-drawing')).toBe('other')
    expect(svg.children.length).toBeGreaterThan(0)
  })
})
