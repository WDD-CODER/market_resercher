import { ChangeDetectionStrategy, Component, input, model } from '@angular/core'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

@Component({
  selector: 'app-number-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './number-stepper.component.html',
  styleUrl: './number-stepper.component.scss',
  host: { role: 'group', '[attr.aria-label]': 'label() || null' },
})
export class NumberStepperComponent {
  /** The accessible name of the group, usually the question. */
  label = input('')
  value = model(0)

  change(by: number) {
    this.value.update((current) => Math.max(0, current + by))
  }
}
