import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { TextKey } from '@content/he'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

export type SaveState = 'saved' | 'saving' | 'offline'

const SAVE_TEXTS: Record<SaveState, TextKey> = {
  saved: 'header.saved',
  saving: 'header.saving',
  offline: 'header.offline',
}

@Component({
  selector: 'app-visit-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './visit-header.component.html',
  styleUrls: ['../progress-dots.scss', './visit-header.component.scss'],
})
export class VisitHeaderComponent {
  name = input.required<string>()
  /** How many of the five stages are reached. */
  done = input(0)
  /** "N of M" of the current part, shown in place of the five stages. */
  progress = input<{ label: TextKey; now: number; total: number } | null>(null)
  saveState = input<SaveState>('saved')

  readonly stages = [1, 2, 3, 4, 5]

  readonly saveText = computed(() => SAVE_TEXTS[this.saveState()])
}
