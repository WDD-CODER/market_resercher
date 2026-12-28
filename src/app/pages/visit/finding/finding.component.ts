import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core'
import { findingParts } from '@domain/finding'
import { formatHours, formatMeeting, formatMoney } from '@domain/format'
import { Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { ProcessPathComponent } from '@shared/process-path/process-path.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { CalculationTableComponent } from '../../report/calculation-table/calculation-table.component'

/** The one finding, for the customer. A number that is not known is left out, never shown as 0. */
@Component({
  selector: 'app-finding',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalculationTableComponent, ProcessPathComponent, TranslatePipe],
  templateUrl: './finding.component.html',
  styleUrls: ['../../../shared/screen.scss', './finding.component.scss'],
})
export class FindingComponent {
  private readonly visits = inject(VisitService)
  private readonly translation = inject(TranslationService)

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog')

  visit = input.required<Visit>()

  tasks = output()

  readonly parts = computed(() => findingParts(this.visit()))

  readonly saving = computed(() => {
    const figures = this.parts()?.figures
    const saved = figures?.saved
    if (!saved || formatHours(saved.expected) === '0') return null
    const { money } = figures
    return {
      hours: { from: formatHours(saved.cautious), to: formatHours(saved.expected) },
      money:
        money && formatMoney(money.expected) !== '0'
          ? { from: formatMoney(money.cautious), to: formatMoney(money.expected) }
          : null,
    }
  })

  /** What was lost last month: money when the average sale is known, else the number of customers. */
  readonly atStake = computed(() => {
    const figures = this.parts()?.figures
    const losses = figures?.losses
    if (!figures || !losses) return null
    const one = losses === 1
    const text = this.translation
    if (figures.atStake !== null && formatMoney(figures.atStake) !== '0') {
      return {
        amount: text.t('finding.money', { n: formatMoney(figures.atStake) }),
        line: text.t(one ? 'finding.lostOne' : 'finding.lost', { n: losses }),
      }
    }
    return {
      amount: text.t(one ? 'finding.customerOne' : 'finding.customers', { n: losses }),
      line: text.t(one ? 'finding.leftOne' : 'finding.left'),
    }
  })

  readonly later = computed(() =>
    (this.parts()?.later ?? [])
      .map(({ title, checked }) =>
        checked ? title : this.translation.t('finding.unchecked', { title }),
      )
      .join(', '),
  )

  readonly meeting = computed(() => {
    const value = this.visit().finding?.nextMeeting
    return value ? formatMeeting(value) : null
  })

  setMeeting(event: Event) {
    const nextMeeting = (event.target as HTMLInputElement).value || null
    this.visits.update((visit) => ({
      ...visit,
      finding: visit.finding && { ...visit.finding, nextMeeting },
    }))
  }

  openPicker(field: HTMLInputElement) {
    try {
      field.showPicker()
    } catch {
      field.focus()
    }
  }

  openCalculation() {
    this.dialog()?.nativeElement.showModal()
  }

  closeCalculation() {
    this.dialog()?.nativeElement.close()
  }
}
