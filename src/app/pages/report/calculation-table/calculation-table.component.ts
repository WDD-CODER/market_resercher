import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Estimate, Range, stepHours, stepSaving } from '@domain/estimate'
import { formatHours } from '@domain/format'
import { Problem } from '@models/visit.model'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

/** How the hours were calculated: rounded rows, and totals rounded from the exact sums. */
@Component({
  selector: 'app-calculation-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './calculation-table.component.html',
  styleUrl: './calculation-table.component.scss',
})
export class CalculationTableComponent {
  problem = input.required<Problem>()
  figures = input.required<Estimate>()

  readonly rows = computed(() => {
    const { steps, casesPerMonth } = this.problem()
    return steps.map((step) => {
      const hours = stepHours(step, casesPerMonth)
      return {
        id: step.id,
        text: step.text,
        hours: hours === null ? null : formatHours(hours),
        saving: this.rounded(stepSaving(step, casesPerMonth)),
      }
    })
  })

  readonly total = computed(() => {
    const { hours, saved } = this.figures()
    return { hours: hours === null ? null : formatHours(hours), saving: this.rounded(saved) }
  })

  private rounded(range: Range | null) {
    return range && { from: formatHours(range.cautious), to: formatHours(range.expected) }
  }
}
