import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core'
import { TextKey } from '@content/he'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { MAX_CARD } from '@domain/profile'
import { HuntAnswer, HuntPrompt, Score, Visit } from '@models/visit.model'
import { AiService } from '@services/ai.service'
import { QuestionBankService, SavedQuestion } from '@services/question-bank.service'
import { VisitService } from '@services/visit.service'
import { AnswerTilesComponent } from '@shared/answer-tiles/answer-tiles.component'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { GuideComponent } from '@shared/guide/guide.component'
import { NumberStepperComponent } from '@shared/number-stepper/number-stepper.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { AiWaitComponent } from '../ai-wait/ai-wait.component'

/** Ten questions and up to two more. */
const MAX_QUESTIONS = 12

/** The answer of a question nothing was said about yet. */
function emptyAnswer(promptId: string): HuntAnswer {
  return { promptId, isProblem: true, choice: '', note: '', timesLastMonth: 1, bother: 2 }
}

const wordingOf = ({ question, choices }: HuntPrompt) =>
  JSON.stringify([question, choices.map((choice) => choice.label)])

@Component({
  selector: 'app-hunt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HelpComponent,
    AiWaitComponent,
    AnswerTilesComponent,
    DrawingComponent,
    GuideComponent,
    NumberStepperComponent,
    TranslatePipe,
  ],
  templateUrl: './hunt.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/question.scss',
    '../../../shared/screen.scss',
    '../../../shared/bookmark.scss',
    './hunt.component.scss',
  ],
  host: {
    '(window:online)': 'setOnline(true)',
    '(window:offline)': 'setOnline(false)',
  },
})
export class HuntComponent {
  private readonly visits = inject(VisitService)
  private readonly ai = inject(AiService)
  private readonly bank = inject(QuestionBankService)

  visit = input.required<Visit>()

  back = output()
  finished = output()

  readonly moods: { score: Score; key: TextKey }[] = [
    { score: 1, key: 'hunt.bother1' },
    { score: 2, key: 'hunt.bother2' },
    { score: 3, key: 'hunt.bother3' },
  ]

  private readonly waiting_ = signal(false)
  readonly waiting = this.waiting_.asReadonly()
  private readonly online_ = signal(navigator.onLine)
  readonly online = this.online_.asReadonly()
  private readonly savedList_ = signal<SavedQuestion[]>([])
  private readonly saving_ = signal(false)
  readonly saving = this.saving_.asReadonly()
  private listed = false
  private attempt = 0

  readonly index = computed(() =>
    Math.min(this.visit().cursor.prompt, this.visit().prompts.length - 1),
  )
  readonly prompt = computed(() => this.visit().prompts[this.index()])
  /** Only a question written for a business says what it is for. */
  readonly tailored = computed(() => this.visit().prompts.some((prompt) => !!prompt.purpose))
  readonly answer = computed(
    () =>
      this.visit().hunt.find((answer) => answer.promptId === this.prompt().id) ??
      emptyAnswer(this.prompt().id),
  )

  /** How many questions were just added, while the screen that says so is open; otherwise 0. */
  readonly added = computed(() =>
    this.visit().cursor.question === 'extra' ? this.visit().prompts.length - 1 - this.index() : 0,
  )

  /** Opened by the button; a question that has a note shows it anyway. */
  readonly noteOpened = linkedSignal({ source: () => this.prompt().id, computation: () => false })

  /** The saved copy of the question on the screen. */
  readonly saved = computed(() =>
    this.savedList_().find((entry) => entry.question === this.prompt().question),
  )

  readonly found = computed(() => {
    const { prompts, hunt } = this.visit()
    return prompts.filter(
      (prompt) =>
        prompt.id !== this.prompt().id &&
        hunt.some((answer) => answer.promptId === prompt.id && answer.isProblem),
    )
  })

  /** The general question on the same subject, offered until an answer is picked. */
  readonly general = computed(() => {
    const prompt = this.prompt()
    const general = HUNT_PROMPTS.find((entry) =>
      prompt.topic === undefined ? entry.id === prompt.id : entry.title === prompt.topic,
    )
    if (!general || wordingOf(general) === wordingOf(prompt) || this.answer().choice) return null
    // The question keeps its place and its id, so that what was said about it stays.
    return prompt.topic === undefined
      ? general
      : { ...general, id: prompt.id, topic: general.title }
  })

  constructor() {
    // Only a question the AI wrote can be saved, so only then are the saved ones read.
    effect(() => {
      if (this.prompt().purpose) untracked(() => void this.readSaved())
    })
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

  setOnline(isOnline: boolean) {
    this.online_.set(isOnline)
  }

  /** The bookmark: saves the question for later visits, or removes it again. */
  async toggleSaved() {
    const prompt = this.prompt()
    const saved = this.saved()
    this.saving_.set(true)
    try {
      if (saved) {
        await this.bank.remove(saved._id)
        this.savedList_.update((list) => list.filter((entry) => entry._id !== saved._id))
      } else {
        const made = await this.bank.save(prompt, this.offer())
        this.savedList_.update((list) => [...list, made])
      }
    } catch {
      // The bookmark stays as it was, so it can be tapped again.
    }
    this.saving_.set(false)
  }

  useGeneral() {
    const general = this.general()
    if (!general) return
    this.visits.update((visit) => ({
      ...visit,
      prompts: visit.prompts.map((prompt) => (prompt.id === general.id ? general : prompt)),
    }))
  }

  pick(choiceId: string | null) {
    const choice = this.prompt().choices.find((entry) => entry.id === choiceId)
    if (!choice) return
    this.save({
      choice: choice.id,
      isProblem: choice.isProblem,
      timesLastMonth: choice.isProblem ? (this.answer().timesLastMonth ?? 1) : null,
    })
  }

  setTimes(timesLastMonth: number) {
    this.save({ timesLastMonth })
  }

  setBother(bother: Score) {
    this.save({ bother })
  }

  setNote(event: Event) {
    this.save({ note: (event.target as HTMLTextAreaElement).value })
  }

  notAProblem() {
    this.next(this.save({ isProblem: false, choice: '', timesLastMonth: null, bother: 2 }))
  }

  /** `hunt` is given when an answer was just stored and the page does not show it yet. */
  next(hunt = this.visit().hunt) {
    const { prompts, moreAsked, profile, business } = this.visit()
    if (this.index() < prompts.length - 1) return this.show(this.index() + 1)
    // Asked once, after the last question, about a business the AI was told about.
    if (moreAsked || !profile || !business.aiConsent) return this.finished.emit()
    void this.askMore(hunt)
  }

  previous() {
    if (this.index() === 0) this.back.emit()
    else this.show(this.index() - 1)
  }

  openAdded() {
    this.show(this.index() + 1)
  }

  /** Goes on without the added questions. */
  dropAdded() {
    const keep = this.index() + 1
    this.visits.update((visit) => ({
      ...visit,
      prompts: visit.prompts.slice(0, keep),
      cursor: { ...visit.cursor, question: '' },
    }))
    this.finished.emit()
  }

  /** Stops waiting for more questions; a late answer changes nothing. */
  skip() {
    this.attempt++
    this.waiting_.set(false)
    this.finished.emit()
  }

  private async askMore(hunt: HuntAnswer[]) {
    const visit = { ...this.visit(), hunt }
    this.visits.update((current) => ({ ...current, moreAsked: true }))
    this.waiting_.set(true)
    const attempt = ++this.attempt
    const more = await this.ai.more(visit)
    if (attempt !== this.attempt) return
    this.waiting_.set(false)
    const added = (more ?? []).slice(0, Math.max(0, MAX_QUESTIONS - visit.prompts.length))
    if (!added.length) return this.finished.emit()
    this.visits.update((current) => ({
      ...current,
      prompts: [...current.prompts, ...added],
      cursor: { ...current.cursor, question: 'extra' },
    }))
  }

  private async readSaved() {
    if (this.listed) return
    this.listed = true
    try {
      const list = await this.bank.list()
      this.savedList_.set(list)
    } catch {
      // Read again at the next question.
      this.listed = false
    }
  }

  /** What the business sells, to name its kind by; nothing without consent. */
  private offer(): string {
    const { business, profile } = this.visit()
    if (!business.aiConsent) return ''
    return (profile?.facts[0].summary || business.kind).slice(0, MAX_CARD)
  }

  private show(prompt: number) {
    this.visits.update((visit) => ({
      ...visit,
      cursor: { ...visit.cursor, prompt, question: '' },
    }))
  }

  private save(part: Partial<HuntAnswer>): HuntAnswer[] {
    const answer = { ...this.answer(), ...part }
    const others = (hunt: HuntAnswer[]) =>
      hunt.filter((entry) => entry.promptId !== answer.promptId)
    this.visits.update((visit) => ({ ...visit, hunt: [...others(visit.hunt), answer] }))
    return [...others(this.visit().hunt), answer]
  }
}
