import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core'
import { hoursRange } from '@domain/format'
import { sortedTasks } from '@domain/rank'
import { taskName } from '@domain/roadmap'
import { SOLUTION_KEYS, solutionOf, withApproval } from '@domain/solution'
import { Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

const SHOWN = 5

const GROUPS = [
  { id: 'now', label: 'group.now', drawing: 'yes', help: 'tasks.now' },
  { id: 'prepare', label: 'group.prepare', drawing: 'repair', help: 'tasks.prepare' },
  { id: 'people', label: 'group.people', drawing: 'talk', help: 'tasks.people' },
] as const

/** Every task that was checked, sorted: possible now, prepare first, stays with people. */
@Component({
  selector: 'app-tasks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, DrawingComponent, TranslatePipe],
  templateUrl: './tasks.component.html',
  styleUrls: ['../../../shared/screen.scss', '../../../shared/tag.scss', './tasks.component.scss'],
  host: { class: 'quiet' },
})
export class TasksComponent {
  private readonly translation = inject(TranslationService)

  readonly solutionKeys = SOLUTION_KEYS

  visit = input.required<Visit>()

  back = output()
  report = output()
  list = output()

  readonly groups = computed(() => {
    const visit = this.visit()
    const sorted = sortedTasks(visit)
    return GROUPS.map(({ id, label, drawing, help }) => ({
      id,
      label,
      drawing,
      help,
      more: Math.max(0, sorted[id].length - SHOWN),
      tasks: sorted[id].slice(0, SHOWN).map((task) => {
        const { step, problem, saving, reasonKey } = task
        return {
          id: `${problem.id}/${step.id}`,
          name: taskName(task, visit),
          solution: solutionOf(step, problem),
          reason: withApproval(this.translation.t(reasonKey), step),
          // What stays with people carries no hours.
          hours: id !== 'people' && saving?.expected ? hoursRange(saving, true) : null,
        }
      }),
    }))
  })
}
