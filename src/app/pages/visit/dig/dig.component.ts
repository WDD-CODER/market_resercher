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
  viewChild,
} from '@angular/core'
import { DigScreen, MAX_STEPS, digScreen, nextScreen, previousScreen } from '@domain/dig-flow'
import { formatWait } from '@domain/format'
import { fixedProbes, isAnswered, probesOf } from '@domain/probes'
import { StepDraft, newStep, stepsFromTold } from '@domain/told'
import {
  Cursor,
  Helper,
  Probe,
  Problem,
  ProcessStep,
  StepKind,
  ToolId,
  Visit,
} from '@models/visit.model'
import { AiService } from '@services/ai.service'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { AnswerTilesComponent, TileOption } from '@shared/answer-tiles/answer-tiles.component'
import { ConfirmDialogComponent } from '@shared/confirm-dialog/confirm-dialog.component'
import { GuideComponent } from '@shared/guide/guide.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { AiWaitComponent } from '../ai-wait/ai-wait.component'
import {
  ACCESS_OPTIONS,
  COUNT_FIELDS,
  DigOption,
  KIND_OPTIONS,
  MINUTE_OPTIONS,
  OWNER_OPTIONS,
  TOOL_OPTIONS,
  WAIT_OPTIONS,
  WHO_OPTIONS,
} from './dig-options'

const HOUR_MINUTES = 60
const DAY_MINUTES = 1440

type WaitUnit = 'hours' | 'days'
type Count = 'exceptionsLastMonth' | 'lossesLastMonth' | 'casesPerMonth'
/** The part of a step whose choices are open. */
type Cell = 'text' | 'who' | 'minutes' | 'wait'

const valueOf = (event: Event) => (event.target as HTMLInputElement).value

/** A number of 0 or more, or `null` for anything else. */
function toNumber(raw: string): number | null {
  const amount = Number(raw.trim())
  return raw.trim() && Number.isFinite(amount) && amount >= 0 ? amount : null
}

/** The deep check of one problem: six screens. */
@Component({
  selector: 'app-dig',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AiWaitComponent,
    AnswerTilesComponent,
    ConfirmDialogComponent,
    GuideComponent,
    HelpComponent,
    TranslatePipe,
  ],
  templateUrl: './dig.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/question.scss',
    '../../../shared/screen.scss',
    './dig.component.scss',
  ],
  host: { class: 'quiet' },
})
export class DigComponent {
  private readonly visits = inject(VisitService)
  private readonly translation = inject(TranslationService)
  private readonly ai = inject(AiService)

  private readonly confirm = viewChild.required(ConfirmDialogComponent)

  visit = input.required<Visit>()

  back = output()
  finished = output()

  readonly minuteOptions = MINUTE_OPTIONS
  readonly countFields = COUNT_FIELDS
  readonly kindOptions = this.tiles(KIND_OPTIONS)
  readonly toolOptions = this.tiles(TOOL_OPTIONS)
  readonly waitOptions = this.tiles(WAIT_OPTIONS)
  readonly ownerOptions = this.tiles(OWNER_OPTIONS)
  readonly accessOptions = this.tiles(ACCESS_OPTIONS)
  /** `who` is stored as the word itself, which the hand-off text prints. */
  readonly whoOptions = this.tiles(WHO_OPTIONS).map((option) => ({ ...option, id: option.label }))

  private readonly waiting_ = signal<'steps' | 'probes' | null>(null)
  readonly waiting = this.waiting_.asReadonly()
  private attempt = 0

  private readonly index = computed(() =>
    Math.min(this.visit().cursor.problem, this.visit().problems.length - 1),
  )
  readonly problem = computed(() => this.visit().problems[this.index()])

  private readonly cursor = computed<Cursor>(() => ({
    ...this.visit().cursor,
    problem: this.index(),
    question: digScreen(this.problem(), this.visit().cursor),
  }))
  readonly screen = computed(() => this.cursor().question as DigScreen)

  readonly told = computed(() => this.problem().told ?? this.problem().trigger)
  readonly canSplit = computed(() => !!this.told().trim() || this.problem().steps.length > 0)

  private readonly place = computed(() => `${this.problem().id}/${this.screen()}`)
  readonly open = linkedSignal<string, { id: string; cell: Cell } | null>({
    source: this.place,
    computation: () => null,
  })
  readonly step = computed<ProcessStep | null>(
    () => this.problem().steps.find((step) => step.id === this.open()?.id) ?? null,
  )
  readonly full = computed(() => this.problem().steps.length >= MAX_STEPS)
  /** Every step says what was done; a step nothing was typed into is dropped on the way on. */
  readonly stepsTold = computed(() => {
    const steps = this.problem().steps
    return steps.some((step) => step.text.trim()) && steps.every((step) => step.text.trim())
  })

  private readonly openedStep = computed(() => `${this.open()?.id}/${this.open()?.cell}`)
  readonly unit = linkedSignal<string, WaitUnit>({
    source: this.openedStep,
    // Read untracked: the unit is set once per opening, not again while a number is typed.
    computation: () => {
      const minutes = untracked(this.step)?.waitMinutes
      return minutes && minutes % DAY_MINUTES === 0 ? 'days' : 'hours'
    },
  })
  readonly waitAmount = computed(() => {
    const minutes = this.step()?.waitMinutes ?? 0
    const size = this.unit() === 'days' ? DAY_MINUTES : HOUR_MINUTES
    return minutes ? `${Math.round((minutes / size) * 100) / 100}` : ''
  })
  readonly asksCustomer = computed(() => (this.step()?.waitMinutes ?? 0) >= HOUR_MINUTES)

  readonly probeIndex = computed(() => (this.screen() === 'probe-2' ? 1 : 0))
  readonly probe = computed<Probe>(() => probesOf(this.problem())[this.probeIndex()])

  constructor() {
    // The two questions are written while the owner reads the steps.
    effect(() => {
      if (this.screen() === 'steps') untracked(() => this.prepare())
    })
    // An answer that arrives after the page was left changes nothing.
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

  kindName(kind: StepKind): string {
    return this.kindOptions.find((option) => option.id === kind)?.label ?? ''
  }

  wait(minutes: number): string {
    return minutes < HOUR_MINUTES ? this.translation.t('dig.noWait') : formatWait(minutes)
  }

  setTold(event: Event) {
    const told = valueOf(event)
    this.updateProblem((problem) => ({ ...problem, told }))
  }

  toggle(id: string, cell: Cell) {
    const open = this.open()
    this.open.set(open?.id === id && open.cell === cell ? null : { id, cell })
  }

  addStep() {
    if (this.full()) return
    const step = newStep()
    this.updateProblem((problem) => ({ ...problem, steps: [...problem.steps, step] }))
    this.open.set({ id: step.id, cell: 'text' })
  }

  async deleteStep(step: ProcessStep) {
    const name = step.text.trim() || this.translation.t('dig.newStep')
    if (!(await this.confirm().ask('dig.confirmDelete', { step: name }))) return
    this.open.set(null)
    this.updateProblem((problem) => ({
      ...problem,
      steps: problem.steps.filter((entry) => entry.id !== step.id),
    }))
  }

  setText(event: Event) {
    this.updateStep({ text: valueOf(event) })
  }

  setKind(kind: string | null) {
    this.updateStep({ kind: kind as StepKind })
  }

  setWho(who: string | null) {
    this.updateStep({ who: who ?? '' })
  }

  setTool(tool: string | null) {
    this.updateStep({ tool: tool as ToolId | null })
  }

  setMinutes(activeMinutes: number | null) {
    this.updateStep({ activeMinutes })
  }

  typeMinutes(event: Event) {
    this.setMinutes(toNumber(valueOf(event)))
  }

  pickWait(id: string | null) {
    this.setWait(Number(id))
  }

  typeWait(event: Event) {
    const size = this.unit() === 'days' ? DAY_MINUTES : HOUR_MINUTES
    this.setWait(Math.round((toNumber(valueOf(event)) ?? 0) * size))
  }

  /** The typed number stays; the unit changes what it counts. */
  setUnit(unit: WaitUnit) {
    const amount = toNumber(this.waitAmount())
    this.unit.set(unit)
    if (amount !== null) {
      this.setWait(Math.round(amount * (unit === 'days' ? DAY_MINUTES : HOUR_MINUTES)))
    }
  }

  setCustomer(customerWaiting: boolean) {
    this.updateStep({ customerWaiting })
  }

  pickProbe(choice: string | null) {
    this.updateProbe({ choice: choice ?? '' })
  }

  setNote(event: Event) {
    this.updateProbe({ note: valueOf(event) })
  }

  countOf(field: Count): number | null {
    return this.problem()[field]
  }

  typeCount(field: Count, event: Event) {
    this.setCount(field, toNumber(valueOf(event)))
  }

  setCount(field: Count, count: number | null) {
    this.updateProblem((problem) => ({ ...problem, [field]: count }))
  }

  setOwner(owner: string | null) {
    this.updateProblem((problem) => ({ ...problem, owner: owner as Helper }))
  }

  setAccess(access: string | null) {
    this.updateProblem((problem) => ({ ...problem, access: access as Helper }))
  }

  next() {
    if (this.screen() === 'tell') {
      void this.split()
      return
    }
    if (this.screen() === 'steps') {
      this.dropBlankSteps()
      void this.probeAndGo()
      return
    }
    const cursor = nextScreen(this.problem(), this.cursor())
    if (cursor) this.show(cursor)
    else this.finish()
  }

  previous() {
    if (this.screen() === 'steps') this.dropBlankSteps()
    const cursor = previousScreen(this.problem(), this.cursor())
    if (cursor.stage === 'choose') this.back.emit()
    else this.show(cursor)
  }

  /** Goes on without the answer that is on its way. */
  skip() {
    const waiting = this.waiting()
    this.attempt++
    this.waiting_.set(null)
    if (waiting === 'steps') this.useSteps(stepsFromTold(this.told()))
    else this.useProbes(null)
  }

  private prepare() {
    const problem = this.problem()
    if (!isAnswered(problem.probes)) void this.ai.probes(this.visit(), problem)
  }

  /** Questions that were answered stay, whatever was corrected in the steps. */
  private async probeAndGo() {
    const problem = this.problem()
    if (!this.visit().business.aiConsent || isAnswered(problem.probes)) {
      return this.useProbes(problem.probes ?? null)
    }
    this.waiting_.set('probes')
    const attempt = ++this.attempt
    const probes = await this.ai.probes(this.visit(), problem)
    if (attempt !== this.attempt) return
    this.waiting_.set(null)
    this.useProbes(probes)
  }

  private useProbes(made: Probe[] | null) {
    this.updateProblem((problem) => ({
      ...problem,
      probes: made ?? problem.probes ?? fixedProbes(),
    }))
    this.show({ ...this.cursor(), question: 'probe-1' })
  }

  /** The same telling keeps the steps; a changed one rebuilds them only after a yes. */
  private async split() {
    const told = this.told().trim()
    const { steps, trigger } = this.problem()
    if (steps.length && (!told || told === trigger.trim())) {
      this.show({ ...this.cursor(), question: 'steps' })
      return
    }
    if (!told) return
    const attempt = ++this.attempt
    if (steps.length) {
      const rebuild = await this.confirm().ask('dig.confirmRetell', undefined, {
        yes: 'dig.retellYes',
        no: 'dig.retellNo',
      })
      if (attempt !== this.attempt) return
      if (!rebuild) {
        this.updateProblem((problem) => ({ ...problem, told, trigger: told }))
        this.show({ ...this.cursor(), question: 'steps' })
        return
      }
    }
    if (!this.visit().business.aiConsent) return this.useSteps(stepsFromTold(told))

    this.waiting_.set('steps')
    const drafts = await this.ai.steps(this.visit(), told)
    if (attempt !== this.attempt) return
    this.waiting_.set(null)
    this.useSteps(drafts ?? stepsFromTold(told))
  }

  private useSteps(drafts: StepDraft[]) {
    const told = this.told().trim()
    this.updateProblem((problem) => ({
      ...problem,
      told,
      trigger: told,
      steps: drafts.map((draft) => newStep(draft)),
    }))
    this.show({ ...this.cursor(), question: 'steps' })
  }

  private finish() {
    this.updateProblem((problem) => ({
      ...problem,
      owner: problem.owner ?? 'unknown',
      access: problem.access ?? 'unknown',
    }))
    this.visits.update((visit) => {
      if (!visit.finding?.partial) return visit
      const finding = { ...visit.finding }
      delete finding.partial
      return { ...visit, finding }
    })
    this.finished.emit()
  }

  private tiles(options: DigOption[]): TileOption[] {
    return options.map(({ id, key, drawing }) => ({
      id,
      drawing,
      label: this.translation.t(key),
    }))
  }

  private dropBlankSteps() {
    if (this.problem().steps.every((step) => step.text.trim())) return
    this.updateProblem((problem) => ({
      ...problem,
      steps: problem.steps.filter((step) => step.text.trim()),
    }))
  }

  private show(cursor: Cursor) {
    this.visits.update((visit) => ({ ...visit, cursor }))
  }

  private setWait(waitMinutes: number) {
    this.updateStep(
      waitMinutes < HOUR_MINUTES ? { waitMinutes, customerWaiting: false } : { waitMinutes },
    )
  }

  private updateStep(part: Partial<ProcessStep>) {
    const id = this.open()?.id
    this.updateProblem((problem) => ({
      ...problem,
      steps: problem.steps.map((step) => (step.id === id ? { ...step, ...part } : step)),
    }))
  }

  private updateProbe(part: Partial<Probe>) {
    const at = this.probeIndex()
    this.updateProblem((problem) => {
      const probes = probesOf(problem).map((probe, index) =>
        index === at ? { ...probe, ...part } : probe,
      )
      // The answer about exceptions also goes where the hand-off reads it.
      const exception =
        probes[0].question === this.translation.t('dig.exception')
          ? probes[0].note
          : problem.exception
      return { ...problem, probes, exception }
    })
  }

  private updateProblem(change: (problem: Problem) => Problem) {
    const id = this.problem().id
    const cursor = this.cursor()
    this.visits.update((visit) => ({
      ...visit,
      cursor,
      problems: visit.problems.map((problem) => (problem.id === id ? change(problem) : problem)),
    }))
  }
}
