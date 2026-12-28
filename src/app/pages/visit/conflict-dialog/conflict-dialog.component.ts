import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  output,
  viewChild,
} from '@angular/core'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

/** Shown while the visit has two versions; it closes only by choosing one. */
@Component({
  selector: 'app-conflict-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './conflict-dialog.component.html',
  styleUrl: '../../../shared/confirm-dialog/confirm-dialog.component.scss',
})
export class ConflictDialogComponent {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

  keepMine = output()
  takeTheirs = output()

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal())
  }
}
