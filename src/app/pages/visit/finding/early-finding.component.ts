import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core'
import { Visit } from '@models/visit.model'
import { AiService } from '@services/ai.service'
import { VisitService } from '@services/visit.service'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { AiWaitComponent } from '../ai-wait/ai-wait.component'

/** What the customer sees after stopping early. */
@Component({
  selector: 'app-early-finding',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, AiWaitComponent, TranslatePipe],
  templateUrl: './early-finding.component.html',
  styleUrls: [
    '../../../shared/card.scss',
    '../../../shared/question.scss',
    '../../../shared/screen.scss',
    './early-finding.component.scss',
  ],
})
export class EarlyFindingComponent implements OnInit {
  private readonly visits = inject(VisitService)
  private readonly ai = inject(AiService)

  visit = input.required<Visit>()

  more = output()
  report = output()

  private readonly waiting_ = signal(false)
  readonly waiting = this.waiting_.asReadonly()
  private attempt = 0

  constructor() {
    // An answer that arrives after the page was left changes nothing.
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

  ngOnInit() {
    const { early, business } = this.visit()
    if (early && !early.worded && business.aiConsent) void this.word()
  }

  /** The template is already stored, so going on only stops the wait. */
  skip() {
    this.attempt++
    this.waiting_.set(false)
  }

  private async word() {
    const attempt = ++this.attempt
    this.waiting_.set(true)
    const wording = await this.ai.earlyFinding(this.visit())
    if (attempt !== this.attempt) return
    this.waiting_.set(false)
    if (!wording) return
    this.visits.update((visit) => ({
      ...visit,
      early: visit.early && { ...visit.early, ...wording, worded: true },
    }))
  }
}
