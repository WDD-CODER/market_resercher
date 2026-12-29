import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { DRAWING_IDS, DrawingId } from '@models/visit.model'

@Component({
  selector: 'app-drawing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drawing.component.html',
  styleUrl: './drawing.component.scss',
})
export class DrawingComponent {
  /** A `DrawingId`; a plain string is accepted because stored or AI-written data may hold anything. */
  id = input.required<string>()
  size = input(80)

  readonly drawing = computed<DrawingId>(
    () => DRAWING_IDS.find((known) => known === this.id()) ?? 'other',
  )
}
