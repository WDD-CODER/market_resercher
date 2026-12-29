import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import { TextKey } from '@content/he'
import { hasMore, talkHandOff } from '@domain/interview'
import { Leak } from '@models/interview.model'
import { Visit } from '@models/visit.model'
import { InterviewService } from '@services/interview.service'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

/** What the conversation found: made once, stored in the visit, printed or copied. */
@Component({
  selector: 'app-result',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DrawingComponent, HelpComponent, TranslatePipe],
  templateUrl: './result.component.html',
  styleUrls: [
    '../../../shared/card.scss',
    '../../../shared/question.scss',
    '../../../shared/screen.scss',
    '../../../shared/tag.scss',
    '../../../shared/page.scss',
    './result.component.scss',
  ],
  // Much text, so the drawings behind it are quieter.
  host: { class: 'quiet' },
})
export class ResultComponent {
  private readonly visits = inject(VisitService)
  private readonly interviews = inject(InterviewService)
  private readonly translation = inject(TranslationService)

  private readonly fallback = viewChild<ElementRef<HTMLTextAreaElement>>('fallback')

  readonly sure: Record<Leak['sure'], TextKey> = {
    said: 'sure.said',
    follows: 'sure.follows',
    check: 'sure.check',
  }
  readonly fix: Record<Leak['solution'], TextKey> = {
    prompt: 'fix.prompt',
    assistant: 'fix.assistant',
    automation: 'fix.automation',
    habit: 'fix.habit',
  }

  visit = input.required<Visit>()

  /** Back to the questions that are still open. */
  more = output()
  list = output()

  private readonly failed_ = signal(false)
  private readonly copied_ = signal<'ready' | 'all' | null>(null)
  private readonly refused_ = signal('')
  readonly failed = this.failed_.asReadonly()
  readonly copied = this.copied_.asReadonly()
  /** A text the browser would not copy; it is shown selected. */
  readonly refused = this.refused_.asReadonly()
  private making = false
  private destroyed = false

  readonly result = computed(() => this.visit().interview?.result ?? null)
  readonly canAsk = computed(() => {
    const { interview, business } = this.visit()
    return !!interview && business.aiConsent && hasMore(interview)
  })

  readonly source = computed(() => {
    const url = this.result()?.compare?.url ?? ''
    return /^https?:\/\//i.test(url) ? url : `https://${url}`
  })

  /** For print: whose report it is, and of which day. */
  readonly heading = computed(() => {
    const { business, createdAt } = this.visit()
    const date = createdAt
      ? new Date(createdAt).toLocaleDateString('he-IL', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : ''
    return [business.name, date].filter(Boolean).join(', ')
  })

  constructor() {
    effect(() => {
      if (!this.result() && !this.failed_()) untracked(() => void this.make())
    })
    effect(() => this.fallback()?.nativeElement.select())
    inject(DestroyRef).onDestroy(() => (this.destroyed = true))
  }

  retry() {
    this.failed_.set(false)
  }

  async copyReady() {
    await this.copy(this.result()?.readyNow.content ?? '', 'ready')
  }

  async copyAll() {
    const keys = { tell: 'talk.tell', yes: 'result.answer', sum: 'result.sum' } as const
    const label = (key: keyof typeof keys) => this.translation.t(keys[key])
    await this.copy(talkHandOff(this.visit(), label), 'all')
  }

  print() {
    window.print()
  }

  private async copy(text: string, what: 'ready' | 'all') {
    this.copied_.set(null)
    this.refused_.set('')
    try {
      await navigator.clipboard.writeText(text)
      this.copied_.set(what)
    } catch {
      this.refused_.set(text)
    }
  }

  private async make() {
    if (this.making) return
    this.making = true
    const asked = this.visit()
    const result = await this.interviews.result(asked)
    this.making = false
    if (this.destroyed) return
    if (!result) return this.failed_.set(true)
    this.visits.update((visit) =>
      visit.id === asked.id && visit.interview
        ? {
            ...visit,
            interview: { ...visit.interview, result },
            // The list shows it as ready, also when the browser's forward button brought the owner here.
            cursor: { ...visit.cursor, stage: 'result' },
          }
        : visit,
    )
  }
}
