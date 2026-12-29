import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core'
import { formatHours } from '@domain/format'
import { sortedTasks } from '@domain/rank'
import { Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

const SHOWN = 5

const GROUPS = [
  { id: 'now', label: 'group.now', drawing: 'yes' },
  { id: 'prepare', label: 'group.prepare', drawing: 'repair' },
  { id: 'people', label: 'group.people', drawing: 'talk' },
] as const

/** Every task that was checked, sorted: possible now, prepare first, stays with people. */
@Component({
  selector: 'app-tasks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DrawingComponent, TranslatePipe],
  templateUrl: './tasks.component.html',
  styleUrls: ['../../../shared/screen.scss', './tasks.component.scss'],
  host: { class: 'quiet' },
})
export class TasksComponent {
  private readonly translation = inject(TranslationService)

  visit = input.required<Visit>()

  back = output()
  report = output()

  readonly groups = computed(() => {
    const sorted = sortedTasks(this.visit())
    const texts = Object.values(sorted).flatMap((tasks) => tasks.map((task) => task.step.text))
    return GROUPS.map(({ id, label, drawing }) => ({
      id,
      label,
      drawing,
      more: Math.max(0, sorted[id].length - SHOWN),
      tasks: sorted[id].slice(0, SHOWN).map(({ step, problem, saving, reasonKey }) => ({
        id: `${problem.id}/${step.id}`,
        name:
          texts.indexOf(step.text) === texts.lastIndexOf(step.text)
            ? step.text
            : this.translation.t('tasks.named', { step: step.text, title: problem.title }),
        reasonKey,
        // What stays with people carries no hours.
        hours:
          id !== 'people' && saving && formatHours(saving.expected) !== '0'
            ? { from: formatHours(saving.cautious), to: formatHours(saving.expected) }
            : null,
      })),
    }))
  })
}
