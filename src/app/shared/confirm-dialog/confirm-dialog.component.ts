import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core'
import { TextKey, TextValues } from '@content/he'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

interface Question {
  key: TextKey
  values?: TextValues
}

/** Other words for the buttons, and lines under the question. */
export interface ConfirmTexts {
  yes?: TextKey
  no?: TextKey
  lines?: TextKey[]
}

@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  private static count = 0
  /** Two dialogs can be on one page; each names its own question. */
  readonly titleId = `confirm-question-${++ConfirmDialogComponent.count}`

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

  private readonly question_ = signal<(ConfirmTexts & Question) | null>(null)
  readonly question = this.question_.asReadonly()

  private resolve: ((answer: boolean) => void) | null = null

  constructor() {
    inject(DestroyRef).onDestroy(() => this.resolve?.(false))
  }

  /** Opens the dialog; resolves `true` only on the yes button. A question still open counts as no. */
  ask(key: TextKey, values?: TextValues, texts: ConfirmTexts = {}): Promise<boolean> {
    this.resolve?.(false)
    this.question_.set({ ...texts, key, values })
    const element = this.dialog().nativeElement
    if (!element.open) element.showModal()
    return new Promise((resolve) => (this.resolve = resolve))
  }

  answer(isYes: boolean) {
    this.dialog().nativeElement.close()
    this.resolve?.(isYes)
    this.resolve = null
  }

  onCancel(event: Event) {
    event.preventDefault()
    this.answer(false)
  }
}
