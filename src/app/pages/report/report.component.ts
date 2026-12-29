import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { findingParts } from '@domain/finding'
import { formatMeeting } from '@domain/format'
import { handOff } from '@domain/hand-off'
import { sortedTasks } from '@domain/rank'
import { TaskGroup, Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { ProcessPathComponent } from '@shared/process-path/process-path.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'
import { CalculationTableComponent } from './calculation-table/calculation-table.component'

const GROUPS: TaskGroup[] = ['now', 'prepare', 'people']

/** The page Dan sends: printed to PDF by the browser, or copied as a hand-off text. */
@Component({
  selector: 'app-report',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalculationTableComponent, ProcessPathComponent, TranslatePipe],
  templateUrl: './report.component.html',
  styleUrls: ['../../shared/screen.scss', './report.component.scss'],
})
export class ReportComponent {
  private readonly translation = inject(TranslationService)

  private readonly fallback = viewChild<ElementRef<HTMLTextAreaElement>>('fallback')

  visit = input.required<Visit>()

  back = output()

  private readonly copy_ = signal<'idle' | 'copied' | 'refused'>('idle')
  readonly copyState = this.copy_.asReadonly()

  readonly parts = computed(() => findingParts(this.visit()))
  readonly handOffText = computed(() => handOff(this.visit()))

  readonly heading = computed(() => {
    const { business, createdAt } = this.visit()
    const date = createdAt
      ? new Date(createdAt).toLocaleDateString('he-IL', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : ''
    return [business.name, date].filter(Boolean).join(', ')
  })

  readonly groups = computed(() => {
    const sorted = sortedTasks(this.visit())
    const texts = Object.values(sorted).flatMap((tasks) => tasks.map((task) => task.step.text))
    return GROUPS.map((id) => ({
      id,
      label: `group.${id}` as const,
      names: sorted[id]
        .map(({ step, problem, reasonKey }) => {
          const name =
            texts.indexOf(step.text) === texts.lastIndexOf(step.text)
              ? step.text
              : this.translation.t('tasks.named', { step: step.text, title: problem.title })
          return id === 'prepare' ? `${name} - ${this.translation.t(reasonKey)}` : name
        })
        .join(', '),
    }))
  })

  readonly meeting = computed(() => {
    const value = this.visit().finding?.nextMeeting
    return value
      ? this.translation.t('report.meeting', { date: formatMeeting(value) })
      : this.translation.t('report.meetingOpen')
  })

  readonly later = computed(() =>
    (this.parts()?.later ?? [])
      .map(({ title, checked }) =>
        checked ? title : this.translation.t('finding.unchecked', { title }),
      )
      .join(', '),
  )

  constructor() {
    // The refused text is shown selected, ready to be copied by hand.
    effect(() => this.fallback()?.nativeElement.select())
  }

  async copyHandOff() {
    try {
      await navigator.clipboard.writeText(this.handOffText())
      this.copy_.set('copied')
    } catch {
      this.copy_.set('refused')
    }
  }

  print() {
    window.print()
  }
}
