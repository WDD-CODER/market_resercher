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
import { findingParts, openedFinding } from '@domain/finding'
import { formatMeeting, formatMoney, hoursRange, moneyRange } from '@domain/format'
import { handOff } from '@domain/hand-off'
import { sortedTasks } from '@domain/rank'
import { readinessLines, readinessOf } from '@domain/readiness'
import { RoadmapTask, roadmapOf, taskName } from '@domain/roadmap'
import { withApproval } from '@domain/solution'
import { TaskGroup, Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { ProcessPathComponent } from '@shared/process-path/process-path.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'
import { CalculationTableComponent } from './calculation-table/calculation-table.component'

const GROUPS: TaskGroup[] = ['now', 'prepare', 'people']

/** The page Dan sends: printed to PDF by the browser, or copied as a hand-off text. */
@Component({
  selector: 'app-report',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, CalculationTableComponent, ProcessPathComponent, TranslatePipe],
  templateUrl: './report.component.html',
  styleUrls: ['../../shared/screen.scss', '../../shared/page.scss', './report.component.scss'],
})
export class ReportComponent {
  private readonly translation = inject(TranslationService)

  private readonly fallback = viewChild<ElementRef<HTMLTextAreaElement>>('fallback')

  visit = input.required<Visit>()

  back = output()
  list = output()

  private readonly copy_ = signal<'idle' | 'copied' | 'refused'>('idle')
  readonly copyState = this.copy_.asReadonly()

  /** An older visit opens straight here: its wording is brought up to date, as the finding does. */
  readonly current = computed(() => {
    const visit = this.visit()
    if (!visit.finding || visit.stoppedAt) return visit
    return { ...visit, finding: openedFinding(visit) }
  })

  readonly parts = computed(() => findingParts(this.current()))
  readonly handOffText = computed(() => handOff(this.current()))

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
    const visit = this.current()
    const sorted = sortedTasks(visit)
    return GROUPS.map((id) => ({
      id,
      label: `group.${id}` as const,
      names: sorted[id]
        .map((task) => {
          const name = taskName(task, visit)
          if (id !== 'prepare') return name
          return `${name} - ${withApproval(this.translation.t(task.reasonKey), task.step)}`
        })
        .join(', '),
    }))
  })

  /** The saving in one line, as the finding says it. */
  readonly saving = computed(() => {
    const figures = this.parts()?.figures
    if (!figures?.saved || !figures.saved.expected) return null
    const { saved, money } = figures
    const sum = money && formatMoney(money.expected) !== '0' ? moneyRange(money) : null
    return { line: [hoursRange(saved), sum].filter(Boolean).join(', '), money: !!sum }
  })

  readonly roadmap = computed(() => {
    const { stages, later } = roadmapOf(this.current())
    return {
      stages: stages.map((tasks, index) => ({
        title: `roadmap.stage${(index + 1) as 1 | 2 | 3}` as const,
        measure: index === 0,
        tasks: tasks.map((task) => ({
          id: task.id,
          line: this.taskLine(task),
          before: task.before && this.translation.t(task.before),
        })),
      })),
      later: later.map((task) => this.taskLine(task)).join(', '),
    }
  })

  readonly readiness = computed(() => {
    const ready = readinessOf(this.current())
    return ready ? readinessLines(ready) : []
  })

  private taskLine({ name, solution, approve }: RoadmapTask): string {
    const parts = [name]
    if (solution) parts.push(this.translation.t(`solution.${solution}`))
    const line = parts.join(' - ')
    return approve ? `${line}, ${this.translation.t('reason.approve')}` : line
  }

  readonly meeting = computed(() => {
    const value = this.current().finding?.nextMeeting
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
