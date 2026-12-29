import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import {
  FACT_IDS,
  describeBusiness,
  factText,
  gapLine,
  knowScreen,
  ownWords,
  profileOf,
} from '@domain/profile'
import { Fact, FactId, HuntPrompt, Profile, ToolId, Visit } from '@models/visit.model'
import { AiService, AiUnderstanding } from '@services/ai.service'
import { VisitService } from '@services/visit.service'
import { AnswerTilesComponent } from '@shared/answer-tiles/answer-tiles.component'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { TOOL_DRAWINGS } from '@shared/process-path/process-path.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { AiWaitComponent } from '../ai-wait/ai-wait.component'

/** Getting to know the business: six subjects, what is still missing, and the summary. */
@Component({
  selector: 'app-know',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AiWaitComponent, AnswerTilesComponent, DrawingComponent, TranslatePipe],
  templateUrl: './know.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/question.scss',
    '../../../shared/screen.scss',
    './know.component.scss',
  ],
})
export class KnowComponent {
  private readonly visits = inject(VisitService)
  private readonly ai = inject(AiService)

  visit = input.required<Visit>()

  back = output()
  finished = output()

  readonly subjects = FACT_IDS
  readonly tools = Object.entries(TOOL_DRAWINGS).map(([id, drawing]) => ({
    id: id as ToolId,
    key: `tool.${id as ToolId}` as const,
    drawing,
  }))

  private readonly waiting_ = signal<'summary' | 'questions' | null>(null)
  readonly waiting = this.waiting_.asReadonly()
  private readonly editing_ = signal<FactId | null>(null)
  readonly editing = this.editing_.asReadonly()
  /** Something confirmed was corrected since the page was opened, so the questions are made again. */
  private corrected = false
  private attempt = 0

  constructor() {
    // An answer that arrives after the page was left changes nothing.
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

  readonly profile = computed(() => profileOf(this.visit()))
  readonly screen = computed(() => knowScreen(this.visit()))

  /** The subject of the screen, or none on the other screens. */
  readonly fact = computed(() => {
    const screen = this.screen()
    return screen.kind === 'subject' ? this.profile().facts[screen.index] : null
  })
  readonly gap = computed(() => {
    const screen = this.screen()
    return screen.kind === 'gap' ? this.profile().gaps[screen.index] : null
  })

  readonly answered = computed(() => {
    const fact = this.fact()
    if (!fact) return false
    const corrected = fact.confirmed && fact.summary.trim() !== ''
    return fact.unknown || corrected || ownWords(fact, this.visit().business.tools) !== ''
  })

  readonly chips = computed(() => {
    const screen = this.screen()
    const reached = screen.kind === 'subject' ? screen.index : this.subjects.length
    return this.subjects.map((id, index) => ({ id, done: index < reached }))
  })

  readonly cards = computed(() => {
    const { facts, gaps } = this.profile()
    return facts.map((fact) => ({ id: fact.id, text: factText(fact, gaps) }))
  })

  factKey(id: FactId) {
    return `fact.${id}` as const
  }

  questionKey(id: FactId) {
    return `ask.${id}` as const
  }

  tipKey(id: FactId) {
    return `tip.${id}` as const
  }

  setAnswer(event: Event) {
    const answer = (event.target as HTMLTextAreaElement).value
    this.changeFact({ answer, unknown: false, summary: '', confirmed: false })
  }

  toggleTool(id: ToolId) {
    const { tools } = this.visit().business
    const next = tools.includes(id) ? tools.filter((tool) => tool !== id) : [...tools, id]
    this.visits.update((visit) => ({ ...visit, business: { ...visit.business, tools: next } }))
    this.changeFact({ unknown: false, summary: '', confirmed: false })
  }

  unknown() {
    if (this.screen().kind === 'gap') {
      this.pick('')
      void this.next()
    } else {
      void this.next(this.changeFact({ answer: '', unknown: true, summary: '', confirmed: false }))
    }
  }

  pick(choice: string | null) {
    const gap = this.gap()
    if (!gap || choice === null) return
    const { facts, gaps } = this.profile()
    this.save({
      gaps: gaps.map((entry) => (entry === gap ? { ...gap, choice } : entry)),
      // A text that was already confirmed gets the new answer in place of the old one.
      facts: facts.map((fact) => {
        if (fact.id !== gap.factId || !fact.confirmed) return fact
        this.corrected = true
        const old = gapLine(gap)
        const line = gapLine(gap, choice)
        const summary =
          old && fact.summary.includes(old)
            ? fact.summary.replace(old, line)
            : [fact.summary, line].filter(Boolean).join(' ')
        return { ...fact, summary: summary.trim().slice(0, 2000) }
      }),
    })
  }

  /** `profile` is given when it was just changed and the page does not show it yet. */
  async next(profile = this.profile()) {
    const screen = this.screen()
    if (screen.kind === 'gap') {
      const last = screen.index === this.profile().gaps.length - 1
      return this.show(last ? 'summary' : `gap${screen.index + 1}`)
    }
    if (screen.kind !== 'subject') return
    if (screen.index < this.subjects.length - 1) return this.show(`${screen.index + 1}`)
    await this.summarise(profile)
  }

  previous() {
    this.editing_.set(null)
    const screen = this.screen()
    const last = this.subjects.length - 1
    if (screen.kind === 'summary') {
      const gaps = this.profile().gaps.length
      return this.show(gaps ? `gap${gaps - 1}` : `${last}`)
    }
    if (screen.kind === 'gap') {
      return this.show(screen.index ? `gap${screen.index - 1}` : `${last}`)
    }
    if (screen.index) return this.show(`${screen.index - 1}`)
    this.show('privacy')
    this.back.emit()
  }

  edit(id: FactId) {
    this.editing_.set(id)
  }

  /** The owner's correction wins over what was said before. */
  correct(id: FactId, event: Event) {
    const summary = (event.target as HTMLTextAreaElement).value
    const unknown = summary.trim() === ''
    this.corrected = true
    this.save({
      ...this.profile(),
      facts: this.profile().facts.map((fact) =>
        fact.id === id ? { ...fact, summary, unknown, confirmed: true } : fact,
      ),
    })
  }

  async confirm() {
    this.editing_.set(null)
    const { facts, gaps } = this.profile()
    const confirmed = facts.map((fact) => ({
      ...fact,
      summary: factText(fact, gaps),
      confirmed: true,
    }))
    const profile = { facts: confirmed, gaps }
    // An answer given again since the last confirmation is unconfirmed: that is a correction too.
    const changed = this.corrected || facts.some((fact) => !fact.confirmed)
    // Read before the change below: it touches neither the questions nor the consent.
    const { prompts, hunt, business } = this.visit()
    const described = describeBusiness({ ...this.visit(), profile })
    this.visits.update((visit) => ({
      ...visit,
      business: { ...visit.business, kind: confirmed[0].summary.slice(0, 120) },
      profile,
      cursor: { ...visit.cursor, question: 'summary' },
    }))

    // Questions that were already answered stay as they were asked.
    if (prompts.length && (hunt.length || !changed)) return this.finished.emit()
    if (!business.aiConsent || !described) return this.startWith(HUNT_PROMPTS)

    this.waiting_.set('questions')
    const attempt = ++this.attempt
    const adapted = await this.ai.prompts({ ...business, kind: described })
    if (attempt === this.attempt) this.startWith(adapted ?? HUNT_PROMPTS)
  }

  /** Goes on with what there is; the answer that is still on its way is ignored. */
  skip() {
    const waiting = this.waiting()
    this.attempt++
    this.waiting_.set(null)
    if (waiting === 'questions') this.startWith(HUNT_PROMPTS)
    else this.understand(null, this.profile())
  }

  private async summarise(profile: Profile) {
    const { business } = this.visit()
    const fresh = profile.facts.some(
      (fact) => !fact.summary && ownWords(fact, business.tools) !== '',
    )
    if (!business.aiConsent || !fresh) return this.understand(null, profile)

    this.waiting_.set('summary')
    const attempt = ++this.attempt
    const understanding = await this.ai.know({ ...this.visit(), profile })
    if (attempt !== this.attempt) return
    this.waiting_.set(null)
    this.understand(understanding, profile)
  }

  /** Without an answer from the AI the owner's own words are the summary. */
  private understand(understanding: AiUnderstanding | null, { facts, gaps }: Profile) {
    const { tools } = this.visit().business
    const summed: Fact[] = facts.map((fact) => {
      if (fact.confirmed) return fact
      const words = ownWords(fact, tools)
      const told = understanding?.summaries.find((entry) => entry.id === fact.id)?.text
      return { ...fact, summary: words ? told || fact.summary || words : '' }
    })
    const asked = understanding
      ? understanding.gaps.map((gap) => ({
          ...gap,
          choice: gaps.find((old) => old.question === gap.question)?.choice ?? '',
        }))
      : gaps.filter((gap) => !summed.find((fact) => fact.id === gap.factId)?.unknown)
    this.save({ facts: summed, gaps: asked })
    this.show(asked.length ? 'gap0' : 'summary')
  }

  private startWith(prompts: HuntPrompt[]) {
    this.visits.update((visit) => ({ ...visit, prompts }))
    this.finished.emit()
  }

  private changeFact(part: Partial<Fact>): Profile {
    const current = this.fact()
    const profile = this.profile()
    if (!current) return profile
    const changed = {
      ...profile,
      facts: profile.facts.map((fact) => (fact.id === current.id ? { ...fact, ...part } : fact)),
    }
    this.save(changed)
    return changed
  }

  private save(profile: Profile) {
    this.visits.update((visit) => ({ ...visit, profile }))
  }

  private show(question: string) {
    this.visits.update((visit) => ({ ...visit, cursor: { ...visit.cursor, question } }))
  }
}
