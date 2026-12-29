import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { TextKey } from '@content/he'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

/** The hourglass while the AI works, with a way not to wait for it. */
@Component({
  selector: 'app-ai-wait',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, DrawingComponent, TranslatePipe],
  template: `
    <app-drawing id="wait" [size]="140" />
    <app-help key="wait"
      ><h1 role="status">{{ text() | t }}</h1></app-help
    >
    <button type="button" class="c-button" data-action="skip" (click)="skip.emit()">
      {{ skipText() | t }}
    </button>
  `,
  styleUrl: './ai-wait.component.scss',
})
export class AiWaitComponent {
  text = input.required<TextKey>()
  skipText = input.required<TextKey>()

  skip = output()
}
