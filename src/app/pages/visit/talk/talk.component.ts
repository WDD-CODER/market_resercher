import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core'
import { LAST_CHECK, emptyInterview } from '@domain/interview'
import { Interview, TalkEntry } from '@models/interview.model'
import { Cursor, HuntPrompt, Visit } from '@models/visit.model'
import { InterviewService, blankEntry } from '@services/interview.service'
import { QuestionBankService, SavedQuestion } from '@services/question-bank.service'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { AnswerTilesComponent } from '@shared/answer-tiles/answer-tiles.component'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

/** What a question must be for the bank of saved questions to take it. */
const BANK = { fewest: 3, most: 5, label: 28, question: 120, title: 40 }

/**
 * The conversation: the free telling, then one screen per entry. What was answered and where it stands are kept in
 * the visit, so that a reload goes on from the same place.
 */
@Component({
  selector: 'app-talk',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnswerTilesComponent, DrawingComponent, HelpComponent, TranslatePipe],
  templateUrl: './talk.component.html',
  styleUrls: [
    '../../../shared/card.scss',
    '../../../shared/field.scss',
    '../../../shared/question.scss',
    '../../../shared/screen.scss',
    '../../../shared/bookmark.scss',
    './talk.component.scss',
  ],
  host: {
    '(window:online)': 'setOnline(true)',
    '(window:offline)': 'setOnline(false)',
  },
})
export class TalkComponent implements OnInit {
  private readonly visits = inject(VisitService)
  private readonly interviews = inject(InterviewService)
  private readonly bank = inject(QuestionBankService)
  private readonly translation = inject(TranslationService)

  visit = input.required<Visit>()

  back = output()
  /** There is nothing more to ask, or the owner ends with what there is. */
  finished = output()
  /** The telling could not be read: go on with the general questions. */
  general = output()

  private readonly waiting_ = signal<'listening' | 'connecting' | null>(null)
  private readonly failed_ = signal<'tell' | 'round' | null>(null)
  private readonly failures_ = signal(0)
  private readonly online_ = signal(navigator.onLine)
  private readonly savedList_ = signal<SavedQuestion[]>([])
  private readonly saving_ = signal(false)
  readonly waiting = this.waiting_.asReadonly()
  readonly failed = this.failed_.asReadonly()
  readonly failures = this.failures_.asReadonly()
  readonly online = this.online_.asReadonly()
  readonly saving = this.saving_.asReadonly()
  private attempt = 0
  private listed = false

  readonly interview = computed(() => this.visit().interview ?? emptyInterview())
  readonly telling = computed(
    () => this.visit().cursor.question === 'tell' || !this.interview().entries.length,
  )
  readonly index = computed(() =>
    Math.max(0, Math.min(this.visit().cursor.prompt, this.interview().entries.length - 1)),
  )
  readonly entry = computed<TalkEntry | null>(() => this.interview().entries[this.index()] ?? null)

  /** What is in the fields of the telling; it replaces the stored one only on "next". */
  readonly told = linkedSignal({
    source: () => this.visit().id,
    computation: () => untracked(() => this.interview().telling),
  })
  readonly area = linkedSignal({
    source: () => this.visit().id,
    computation: () => untracked(() => this.interview().area),
  })

  /** "Not exactly" was tapped on this thought, now or before. */
  readonly correcting = linkedSignal({
    source: () => this.entry()?.id,
    computation: () =>
      untracked(() => {
        const note = this.entry()?.note ?? ''
        return !!note && note !== this.translation.t('talk.exactly')
      }),
  })
  readonly correction = computed(() => {
    const note = this.entry()?.note ?? ''
    const words = [this.translation.t('talk.exactly'), this.translation.t('talk.notExactly')]
    return words.includes(note) ? '' : note
  })

  /** The question as the bank keeps it, or null when it cannot be saved there. */
  readonly keepable = computed<HuntPrompt | null>(() => {
    const entry = this.entry()
    if (!entry || entry.kind !== 'choice' || !entry.purpose) return null
    const { choices, question, purpose } = entry
    if (choices.length < BANK.fewest || choices.length > BANK.most) return null
    if (choices.some((choice) => choice.label.length > BANK.label)) return null
    if (question.length > BANK.question || !question.endsWith('?')) return null
    const title = purpose.slice(0, BANK.title).trim()
    return {
      id: entry.id,
      title,
      question,
      choices: choices.map((choice) => ({ ...choice, isProblem: true })),
      topic: title,
      purpose,
    }
  })

  readonly saved = computed(() =>
    this.savedList_().find((kept) => kept.question === this.entry()?.question),
  )

  constructor() {
    effect(() => {
      if (this.keepable()) untracked(() => void this.readSaved())
    })
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

  ngOnInit() {
    // The page was left or reloaded while a round was on its way.
    const { cursor } = this.visit()
    if (cursor.question === 'round' && this.interview().entries.length) void this.round()
  }

  setOnline(isOnline: boolean) {
    this.online_.set(isOnline)
  }

  setTold(event: Event) {
    this.told.set((event.target as HTMLTextAreaElement).value)
    this.keepDraft()
  }

  setArea(event: Event) {
    this.area.set((event.target as HTMLInputElement).value)
    this.keepDraft()
  }

  /** Reads the telling; the same one as before goes back to the questions it gave. */
  async tell() {
    const telling = this.told().trim()
    const area = this.area().trim()
    if (!telling) return
    const { telling: before, area: where, entries } = this.interview()
    if (entries.length && telling === before && area === where) return this.show(0)

    // Another telling is another business. The old conversation stays until the new questions are here, so that a
    // failed attempt loses nothing; before there is one, the telling itself is kept at once.
    const typed = { ...emptyInterview(), telling, area }
    if (!entries.length) this.save(typed)
    this.move({ prompt: 0, question: 'tell' })
    this.failed_.set(null)
    this.waiting_.set('listening')
    const attempt = ++this.attempt
    const reply = await this.interviews.start({ ...this.current(), interview: typed })
    if (attempt !== this.attempt) return
    this.waiting_.set(null)
    if (!reply) {
      this.failures_.update((count) => count + 1)
      return this.failed_.set('tell')
    }
    const { kind, understood, searchTopics, questions } = reply
    this.save({
      ...emptyInterview(),
      telling,
      area: reply.area,
      kind,
      understood,
      searchTopics,
      entries: questions.map(blankEntry),
    })
    this.area.set(reply.area)
    this.move({ prompt: 0, question: '' })
    this.research(telling)
  }

  pick(choice: string | null) {
    if (choice) this.answer({ choice })
  }

  setNote(event: Event) {
    this.answer({ note: (event.target as HTMLTextAreaElement).value })
  }

  unknown() {
    this.answer({ choice: '', note: '' })
    this.next()
  }

  exactly() {
    this.answer({ note: this.translation.t('talk.exactly') })
    this.next()
  }

  notExactly() {
    if (this.entry()?.note === this.translation.t('talk.exactly')) this.answer({ note: '' })
    this.correcting.set(true)
  }

  /** On a thought that was not exactly right and got no words, that much is still said. */
  corrected() {
    const note = this.current().interview?.entries[this.index()]?.note.trim()
    if (!note) this.answer({ note: this.translation.t('talk.notExactly') })
    this.next()
  }

  next() {
    const { entries, round } = this.current().interview ?? this.interview()
    if (this.index() < entries.length - 1) return this.show(this.index() + 1)
    if (round >= LAST_CHECK) return this.finished.emit()
    void this.round()
  }

  previous() {
    if (this.index() === 0) this.move({ question: 'tell' })
    else this.show(this.index() - 1)
  }

  retry() {
    if (this.failed() === 'tell') void this.tell()
    else void this.round()
  }

  /** Back from the failure to what was last on the screen. */
  leaveFailure() {
    this.failed_.set(null)
    if (this.current().cursor.question === 'round') this.move({ question: '' })
  }

  async toggleSaved() {
    const prompt = this.keepable()
    if (!prompt) return
    const saved = this.saved()
    this.saving_.set(true)
    try {
      if (saved) {
        await this.bank.remove(saved._id)
        this.savedList_.update((list) => list.filter((kept) => kept._id !== saved._id))
      } else {
        const made = await this.bank.save(prompt, this.interview().kind)
        this.savedList_.update((list) => [...list, made])
      }
    } catch {
      // The bookmark stays as it was, so it can be tapped again.
    }
    this.saving_.set(false)
  }

  private async round() {
    const attempt = ++this.attempt
    this.move({ question: 'round' })
    this.failed_.set(null)
    this.waiting_.set('connecting')
    await this.interviews.waitForBrief(this.current().id)
    if (attempt !== this.attempt) return
    const asked = this.current()
    // The result is started before the last check, so that it is waited for less.
    if (asked.interview?.round === LAST_CHECK - 1) this.interviews.prepare(asked)
    const next = await this.interviews.nextRound(asked)
    if (attempt !== this.attempt) return
    this.waiting_.set(null)
    if (!next) return this.failed_.set('round')

    const before = asked.interview!.entries.length
    const added = next.entries.length > before
    // A result stays until an answer changes; new questions alone change none.
    this.save({ ...next, brief: this.current().interview?.brief || next.brief })
    this.move(added ? { prompt: before, question: '' } : { question: '' })
    if (!added) this.finished.emit()
  }

  private research(telling: string) {
    const visit = this.current()
    this.interviews.research(visit, (brief) => {
      this.visits.update((now) =>
        now.id === visit.id && now.interview?.telling === telling
          ? { ...now, interview: { ...now.interview, brief } }
          : now,
      )
    })
  }

  /** Before there are questions the fields are kept as they are typed, so that a reload loses nothing. */
  private keepDraft() {
    if (this.interview().entries.length) return
    this.save({ ...this.interview(), telling: this.told(), area: this.area() })
  }

  /** The visit as it is now; the input follows only when the page is drawn again. */
  private current(): Visit {
    return this.visits.visit() ?? this.visit()
  }

  private answer(part: Partial<Pick<TalkEntry, 'choice' | 'note'>>) {
    const id = this.entry()?.id
    const interview = this.current().interview
    const open = interview?.entries.find((entry) => entry.id === id)
    if (!interview || !open) return
    // "Do not know" or "exactly" tapped again changes nothing, and a made result stays.
    const keys = Object.keys(part) as (keyof typeof part)[]
    if (keys.every((key) => part[key] === open[key])) return
    this.save({
      ...interview,
      entries: interview.entries.map((entry) => (entry.id === id ? { ...entry, ...part } : entry)),
      // A result made from other answers is not the result any more.
      result: null,
    })
  }

  private save(interview: Interview) {
    this.visits.update((visit) => ({
      ...visit,
      interview,
      // Without a result the visit is back in the conversation, also when the browser's back button brought it here.
      cursor: interview.result ? visit.cursor : { ...visit.cursor, stage: 'talk' },
    }))
  }

  private show(prompt: number) {
    this.move({ prompt, question: '' })
  }

  private move(part: Partial<Cursor>) {
    this.visits.update((visit) => ({ ...visit, cursor: { ...visit.cursor, ...part } }))
  }

  private async readSaved() {
    if (this.listed) return
    this.listed = true
    try {
      this.savedList_.set(await this.bank.list())
    } catch {
      // Read again at the next question.
      this.listed = false
    }
  }
}
