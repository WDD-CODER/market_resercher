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

@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

  private readonly question_ = signal<{ key: TextKey; values?: TextValues } | null>(null)
  readonly question = this.question_.asReadonly()

  private resolve: ((answer: boolean) => void) | null = null

  constructor() {
    inject(DestroyRef).onDestroy(() => this.resolve?.(false))
  }

  /** Opens the dialog; resolves `true` only on the yes button. A question still open counts as no. */
  ask(key: TextKey, values?: TextValues): Promise<boolean> {
    this.resolve?.(false)
    this.question_.set({ key, values })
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
