import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { HELP, HelpKey } from '@content/help'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

/** The distance kept from the edge of the screen and from the button, in pixels. */
const GAP = 8

/**
 * The "?" beside a heading or a figure, which it wraps, and the short text it opens. The browser's popover keeps one
 * open at a time and closes it on a tap elsewhere.
 */
@Component({
  selector: 'app-help',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './help.component.html',
  styleUrl: './help.component.scss',
  host: {
    '(keydown.escape)': 'onEscape($event)',
    '(document:click)': 'onPress($event)',
    '(window:resize)': 'place()',
    '(window:scroll)': 'place()',
  },
})
export class HelpComponent {
  private static count = 0
  readonly id = `help-${++HelpComponent.count}`

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly changes = inject(ChangeDetectorRef)
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button')
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text')

  key = input.required<HelpKey>()
  /** A second text for the same place, such as the bookmark beside a question. */
  also = input<HelpKey | null>(null)
  /** The first screen of a part also offers its guide again. */
  replay = input(false)

  again = output()

  private readonly open_ = signal(false)
  readonly open = this.open_.asReadonly()

  readonly lines = computed(() => {
    const also = this.also()
    return also ? [...HELP[this.key()], ...HELP[also]] : HELP[this.key()]
  })

  onBeforeToggle(event: Event) {
    this.open_.set((event as ToggleEvent).newState === 'open')
    // The text has to be there before it is measured.
    this.changes.detectChanges()
  }

  onEscape(event: Event) {
    if (!this.open()) return
    // A window around the help stays open.
    event.preventDefault()
    this.close()
    this.button().nativeElement.focus()
  }

  onPress(event: Event) {
    // By the keyboard too: "next" closes the help of the question it leaves.
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close()
  }

  showGuide() {
    this.close()
    this.button().nativeElement.focus()
    this.again.emit()
  }

  /** Under the button, or over it when there is more room there, and always inside the screen. */
  place() {
    if (!this.open()) return
    const text = this.text().nativeElement
    const anchor = this.button().nativeElement.getBoundingClientRect()
    const { clientWidth, clientHeight } = document.documentElement
    const width = text.offsetWidth
    const middle = anchor.left + anchor.width / 2 - width / 2
    text.style.left = `${Math.max(GAP, Math.min(middle, clientWidth - width - GAP))}px`

    const below = clientHeight - anchor.bottom - 2 * GAP
    const above = anchor.top - 2 * GAP
    const under = text.scrollHeight <= below || below >= above
    const room = Math.max(0, under ? below : above)
    text.style.maxHeight = `${room}px`
    const top = under ? anchor.bottom + GAP : anchor.top - GAP - text.offsetHeight
    text.style.top = `${Math.max(GAP, top)}px`
  }

  private close() {
    this.text().nativeElement.hidePopover()
  }
}
