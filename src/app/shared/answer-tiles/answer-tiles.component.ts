import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
} from '@angular/core'
import { DrawingId } from '@models/visit.model'
import { DrawingComponent } from '@shared/drawing/drawing.component'

export interface TileOption {
  id: string
  label: string
  drawing: DrawingId
}

@Component({
  selector: 'app-answer-tiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DrawingComponent],
  templateUrl: './answer-tiles.component.html',
  styleUrl: './answer-tiles.component.scss',
  host: { role: 'radiogroup', '[attr.aria-label]': 'label() || null' },
})
export class AnswerTilesComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  options = input.required<TileOption[]>()
  /** The smaller tiles, for a row of five or more. */
  small = input(false)
  /** The accessible name of the group, usually the question. */
  label = input('')
  value = model<string | null>(null)

  /** The one tile the Tab key reaches: the chosen one, or the first. */
  readonly tabStop = computed(
    () => (this.options().find((option) => option.id === this.value()) ?? this.options()[0])?.id,
  )

  onKey(event: KeyboardEvent, index: number) {
    const isRtl = getComputedStyle(this.host.nativeElement).direction === 'rtl'
    const steps: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      ArrowLeft: isRtl ? 1 : -1,
      ArrowRight: isRtl ? -1 : 1,
    }
    const move = steps[event.key]
    if (!move) return
    event.preventDefault()
    const count = this.options().length
    const next = (index + move + count) % count
    this.value.set(this.options()[next].id)
    this.host.nativeElement.querySelectorAll('button')[next].focus()
  }
}
