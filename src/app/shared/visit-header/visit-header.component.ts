import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { TextKey } from '@content/he'
import { Progress } from '@domain/progress'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

export type SaveState = 'saved' | 'saving' | 'offline'

const SAVE_TEXTS: Record<SaveState, TextKey> = {
  saved: 'header.saved',
  saving: 'header.saving',
  offline: 'header.offline',
}

const PART_LABELS: Record<Exclude<Progress['part'], 'done'>, TextKey> = {
  know: 'know.progress',
  ask: 'progress.ask',
  check: 'progress.check',
}

@Component({
  selector: 'app-visit-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './visit-header.component.html',
  styleUrl: './visit-header.component.scss',
})
export class VisitHeaderComponent {
  name = input.required<string>()
  /** "N of M" of the current part. */
  progress = input<Progress | null>(null)
  /** A short line under the bar. */
  note = input('')
  saveState = input<SaveState>('saved')
  /** The visit can be ended here with a result. */
  canStop = input(false)

  stop = output()

  readonly labels = PART_LABELS

  readonly saveText = computed(() => SAVE_TEXTS[this.saveState()])
}
