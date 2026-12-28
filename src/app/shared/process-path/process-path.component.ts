import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core'
import { DrawingId, ProcessStep, StepKind, ToolId } from '@models/visit.model'
import { TranslatePipe } from '../../core/pipes/translate.pipe'
import { TranslationService } from '@services/translation.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'

export const TOOL_DRAWINGS: Record<ToolId, DrawingId> = {
  whatsapp: 'message',
  phone: 'phone',
  email: 'email',
  paper: 'document',
  excel: 'typing',
  system: 'search',
}

const KIND_DRAWINGS: Record<StepKind, DrawingId> = {
  retype: 'typing',
  chase: 'reminder',
  message: 'message',
  schedule: 'week',
  lookup: 'search',
  decide: 'decision',
  human: 'talk',
}

/** A wait shorter than this draws no hourglass. */
const SHOWN_WAIT_MINUTES = 60

interface PathWait {
  label: string
  isLargest: boolean
  customerWaiting: boolean
}

interface PathStep {
  id: string
  text: string
  drawing: DrawingId
  minutes: number | null
  wait: PathWait | null
}

@Component({
  selector: 'app-process-path',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DrawingComponent, TranslatePipe],
  templateUrl: './process-path.component.html',
  styleUrl: './process-path.component.scss',
})
export class ProcessPathComponent {
  private readonly translation = inject(TranslationService)

  steps = input.required<ProcessStep[]>()
  highlightId = input<string | null>(null)
  /** The process is still being told: the path ends with "what happened next?". */
  open = input(false)
  /** Each step can be tapped. */
  selectable = input(false)

  picked = output<string>()

  readonly items = computed<PathStep[]>(() => {
    const steps = this.steps()
    const largest = Math.max(0, ...steps.map((step) => step.waitMinutes))
    const largestId = steps.find((step) => step.waitMinutes === largest)?.id
    return steps.map((step) => ({
      id: step.id,
      text: step.text,
      drawing: step.tool ? TOOL_DRAWINGS[step.tool] : KIND_DRAWINGS[step.kind],
      minutes: step.activeMinutes,
      wait:
        step.waitMinutes < SHOWN_WAIT_MINUTES
          ? null
          : {
              label: this.waitLabel(step.waitMinutes),
              isLargest: step.id === largestId,
              customerWaiting: step.customerWaiting,
            },
    }))
  })

  private waitLabel(minutes: number): string {
    if (minutes >= 1440) {
      const days = Math.round(minutes / 1440)
      if (days === 1) return this.translation.t('wait.day')
      return days === 2
        ? this.translation.t('wait.twoDays')
        : this.translation.t('wait.days', { n: days })
    }
    const hours = Math.round(minutes / 60)
    if (hours === 1) return this.translation.t('wait.hour')
    return hours === 2
      ? this.translation.t('wait.twoHours')
      : this.translation.t('wait.hours', { n: hours })
  }
}
