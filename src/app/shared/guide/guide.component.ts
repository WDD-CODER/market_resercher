import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Injectable,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core'
import { TextKey } from '@content/he'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

export type GuidePart = 'know' | 'ask' | 'check'

export const SEEN_KEY = 'guide.seen'

const CARDS: Record<GuidePart, { title: TextKey; text: TextKey }[]> = {
  know: [
    { title: 'guide.know1', text: 'guide.know1Text' },
    { title: 'guide.know2', text: 'guide.know2Text' },
    { title: 'guide.know3', text: 'guide.know3Text' },
  ],
  ask: [
    { title: 'guide.ask1', text: 'guide.ask1Text' },
    { title: 'guide.ask2', text: 'guide.ask2Text' },
    { title: 'guide.ask3', text: 'guide.ask3Text' },
  ],
  check: [
    { title: 'guide.check1', text: 'guide.check1Text' },
    { title: 'guide.check2', text: 'guide.check2Text' },
    { title: 'guide.check3', text: 'guide.check3Text' },
  ],
}

/** The parts this tablet has seen the guide of. Kept in the browser, never on the visit. */
@Injectable({ providedIn: 'root' })
export class GuideSeenService {
  /** For a browser that refuses storage: then the guide comes back only after a reload. */
  private readonly now = new Set<string>()

  has(part: GuidePart): boolean {
    return this.now.has(part) || this.stored().includes(part)
  }

  add(part: GuidePart) {
    this.now.add(part)
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...this.stored(), part])]))
    } catch {
      // Storage is blocked or full.
    }
  }

  private stored(): string[] {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]')
      return Array.isArray(value) ? value.map(String) : []
    } catch {
      return []
    }
  }
}

/** Up to three cards the first time a part opens on this tablet. */
@Component({
  selector: 'app-guide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './guide.component.html',
  styleUrl: '../confirm-dialog/confirm-dialog.component.scss',
})
export class GuideComponent {
  private static count = 0
  readonly titleId = `guide-title-${++GuideComponent.count}`

  private readonly seen = inject(GuideSeenService)
  private readonly changes = inject(ChangeDetectorRef)
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

  part = input.required<GuidePart>()
  /** The questions are the general ones, so no card may say they were built for this business. */
  general = input(false)

  private readonly index_ = signal<number | null>(null)
  readonly index = this.index_.asReadonly()
  readonly total = computed(() => CARDS[this.part()].length)
  readonly card = computed(() => {
    const index = this.index()
    if (index === null) return null
    const card = CARDS[this.part()][index]
    return this.general() && card.text === 'guide.ask1Text'
      ? { ...card, text: 'guide.ask1PlainText' as const }
      : card
  })

  constructor() {
    afterNextRender(() => {
      if (!this.seen.has(this.part())) this.show()
    })
  }

  /** From the first card, also when it was seen before. */
  show() {
    this.seen.add(this.part())
    this.index_.set(0)
    // The first card is in the window before it opens, so that the focus lands on its button.
    this.changes.detectChanges()
    this.dialog().nativeElement.showModal()
  }

  next() {
    const next = (this.index() ?? 0) + 1
    if (next < this.total()) this.index_.set(next)
    else this.close()
  }

  close() {
    this.dialog().nativeElement.close()
    this.index_.set(null)
  }
}
