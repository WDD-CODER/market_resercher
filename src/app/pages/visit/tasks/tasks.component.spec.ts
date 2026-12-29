import { TestBed } from '@angular/core/testing'
import { aProblem, aStep, aVisit, theWorkedExample } from '@domain/test-data'
import { Problem } from '@models/visit.model'
import { TasksComponent } from './tasks.component'

describe('TasksComponent', () => {
  async function render(problems: Problem[]) {
    const fixture = TestBed.createComponent(TasksComponent)
    fixture.componentRef.setInput('visit', aVisit({ problems }))
    await fixture.whenStable()
    const page = fixture.nativeElement as HTMLElement
    const group = (name: string) =>
      page.querySelector(`[data-group="${name}"]`)!.textContent!.replace(/\s+/g, ' ')
    return { page, group }
  }

  it('sorts the worked example with a reason and the hours', async () => {
    const { group } = await render([theWorkedExample()])

    expect(group('now')).toContain('כתיבת ההצעה')
    expect(group('now')).toContain('אותם פרטים נרשמים שוב')
    expect(group('now')).toContain('5 עד 8 שעות בחודש')
    expect(group('prepare')).toContain('אין כאן משימות')
  })

  it('names the kind of solution and who approves what is sent', async () => {
    const { group } = await render([theWorkedExample()])

    expect(group('now')).toContain('אוטומציה מלאה')
    expect(group('now')).toContain('תזכורת קבועה, ואתם מאשרים')
  })

  it('shows five cards of a group and counts the rest', async () => {
    const steps = Array.from({ length: 7 }, (_, i) => aStep({ id: `s${i}`, text: `שלב ${i}` }))

    const { page, group } = await render([aProblem({ steps })])

    expect(page.querySelectorAll('[data-group="now"] article').length).toBe(5)
    expect(group('now')).toContain('ועוד 2')
  })

  it('adds the name of the problem to two tasks with the same text', async () => {
    const { group } = await render([
      aProblem({ steps: [aStep({ text: 'מעקב' })] }),
      aProblem({ id: 'b', title: 'שנייה', steps: [aStep({ id: 'b', text: 'מעקב' })] }),
    ])

    expect(group('now')).toContain('מעקב (הצעות מחיר)')
    expect(group('now')).toContain('מעקב (שנייה)')
  })
})
