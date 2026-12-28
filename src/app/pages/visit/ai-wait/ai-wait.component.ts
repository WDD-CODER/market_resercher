import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { TextKey } from '@content/he'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

/** The hourglass while the AI works, with a way not to wait for it. */
@Component({
  selector: 'app-ai-wait',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DrawingComponent, TranslatePipe],
  template: `
    <app-drawing id="wait" [size]="140" />
    <h1 role="status">{{ text() | t }}</h1>
    <button type="button" class="c-button" data-action="skip" (click)="skip.emit()">
      {{ skipText() | t }}
    </button>
  `,
  styles: `
    :host {
      display: grid
      flex: 1
      justify-items: center
      align-content: center
      gap: var(--space-l)

      text-align: center

      padding-block: var(--space-xl)
      padding-inline: var(--space-m)
    }
  `,
})
export class AiWaitComponent {
  text = input.required<TextKey>()
  skipText = input.required<TextKey>()

  skip = output()
}
