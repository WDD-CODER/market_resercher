import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core'
import {
  DigQuestion,
  MAX_STEPS,
  digQuestion,
  endOfSteps,
  nextQuestion,
  previousQuestion,
  withoutStep,
} from '@domain/dig-flow'
import { Cursor, Problem, ProcessStep, StepKind, ToolId, Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { AnswerTilesComponent, TileOption } from '@shared/answer-tiles/answer-tiles.component'
import { ProcessPathComponent } from '@shared/process-path/process-path.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import {
  DigOption,
  KIND_OPTIONS,
  MINUTE_OPTIONS,
  TOOL_OPTIONS,
  WAIT_OPTIONS,
  WHO_OPTIONS,
} from './dig-options'

const HOUR_MINUTES = 60
const DAY_MINUTES = 1440

type WaitUnit = 'hours' | 'days'
type Count = 'exceptionsLastMonth' | 'lossesLastMonth' | 'casesPerMonth'
type Mark = 'lookedFor' | 'typedTwice' | 'decision'

function newStep(): ProcessStep {
  return {
    id: crypto.randomUUID(),
    text: '',
    who: '',
    tool: null,
    kind: 'human',
    activeMinutes: null,
    waitMinutes: 0,
    customerWaiting: false,
    lookedFor: '',
    typedTwice: false,
    decision: '',
    group: null,
  }
}

/** A step nothing was said about; at most its kind was tapped. */
function isBlank(step: ProcessStep): boolean {
  return (
    !step.text.trim() &&
    !step.who &&
    step.tool === null &&
    step.activeMinutes === null &&
    step.waitMinutes === 0 &&
    !step.lookedFor &&
    !step.typedTwice &&
    !step.decision
  )
}

const valueOf = (event: Event) => (event.target as HTMLInputElement).value

/** A number of 0 or more, or `null` for anything else. */
function toNumber(raw: string): number | null {
  const amount = Number(raw.trim())
  return raw.trim() && Number.isFinite(amount) && amount >= 0 ? amount : null
}

/** The deep check of one real case: one question per screen, the process drawn below. */
@Component({
  selector: 'app-dig',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnswerTilesComponent, ProcessPathComponent, TranslatePipe],
  templateUrl: './dig.component.html',
  styleUrls: ['../../../shared/field.scss', '../../../shared/screen.scss', './dig.component.scss'],
})
export class DigComponent {
  private readonly visits = inject(VisitService)
  private readonly translation = inject(TranslationService)

  visit = input.required<Visit>()

  back = output()
  finished = output()

  readonly minuteOptions = MINUTE_OPTIONS
  readonly kindOptions = this.tiles(KIND_OPTIONS)
  readonly toolOptions = this.tiles(TOOL_OPTIONS)
  readonly waitOptions = this.tiles(WAIT_OPTIONS)
  /** `who` is stored as the word itself, which the hand-off text prints. */
  readonly whoOptions = this.tiles(WHO_OPTIONS).map((option) => ({ ...option, id: option.label }))

  private readonly index = computed(() =>
    Math.min(this.visit().cursor.problem, this.visit().problems.length - 1),
  )
  readonly problem = computed(() => this.visit().problems[this.index()])

  /** The stored place, moved back to what the process really holds. */
  private readonly cursor = computed<Cursor>(() => {
    const cursor = this.visit().cursor
    const count = this.problem().steps.length
    const step = Math.min(cursor.step, count)
    let question = digQuestion(cursor)
    const needsStep = question === 'step-work' || question === 'step-wait'
    if ((needsStep && step >= count) || (question === 'marks' && !count)) question = 'step-what'
    return { ...cursor, problem: this.index(), step, question }
  })

  readonly question = computed(() => this.cursor().question as DigQuestion)
  readonly stepIndex = computed(() => this.cursor().step)
  readonly step = computed<ProcessStep | null>(() => this.problem().steps[this.stepIndex()] ?? null)
  /** The process holds no more steps. */
  readonly full = computed(() => !this.step() && this.stepIndex() >= MAX_STEPS)
  /** A described step, or one that can be dropped unnoticed, may be the last. */
  readonly canEnd = computed(() => {
    const step = this.step()
    return !step || !!step.text.trim() || isBlank(step)
  })
  readonly canGoOn = computed(() => this.question() !== 'step-what' || !!this.step()?.text.trim())
  /** The process is still being told. */
  readonly telling = computed(
    () => this.question() === 'trigger' || this.question().startsWith('step-'),
  )

  private readonly screen = computed(
    () => `${this.problem().id}/${this.stepIndex()}/${this.question()}`,
  )

  private readonly otherOpened = linkedSignal({ source: this.screen, computation: () => false })
  /** The number for another wait is shown: asked for, or the stored wait has no tile. */
  readonly otherWait = computed(() => {
    const minutes = this.step()?.waitMinutes ?? 0
    return this.otherOpened() || !this.waitOptions.some((option) => option.id === `${minutes}`)
  })
  readonly unit = linkedSignal<string, WaitUnit>({
    source: this.screen,
    // Read untracked: the unit is set once per screen, not again while a number is typed.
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

  /** Switches turned on here; one with a text stays on by itself. */
  private readonly switched = signal<string[]>([])

  setTrigger(event: Event) {
    const trigger = valueOf(event)
    this.updateProblem((problem) => ({ ...problem, trigger }))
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
    this.otherOpened.set(false)
    this.setWait(Number(id))
  }

  openOther() {
    this.otherOpened.set(true)
  }

  typeWait(event: Event) {
    this.otherOpened.set(true)
    const size = this.unit() === 'days' ? DAY_MINUTES : HOUR_MINUTES
    this.setWait(Math.round((toNumber(valueOf(event)) ?? 0) * size))
  }

  /** The typed number stays; the unit changes what it counts. */
  setUnit(unit: WaitUnit) {
    const amount = toNumber(this.waitAmount())
    this.otherOpened.set(true)
    this.unit.set(unit)
    if (amount !== null) {
      this.setWait(Math.round(amount * (unit === 'days' ? DAY_MINUTES : HOUR_MINUTES)))
    }
  }

  setCustomer(customerWaiting: boolean) {
    this.updateStep({ customerWaiting })
  }

  isOn(step: ProcessStep, mark: Mark): boolean {
    return !!step[mark] || this.switched().includes(`${step.id}/${mark}`)
  }

  toggleMark(step: ProcessStep, mark: Mark) {
    const on = !this.isOn(step, mark)
    if (mark === 'typedTwice') {
      this.updateStepAt(step.id, { typedTwice: on })
      return
    }
    const key = `${step.id}/${mark}`
    this.switched.update((keys) => (on ? [...keys, key] : keys.filter((entry) => entry !== key)))
    if (!on) this.updateStepAt(step.id, { [mark]: '' })
  }

  setMarkText(step: ProcessStep, mark: 'lookedFor' | 'decision', event: Event) {
    // The switch stays on while the text is erased and typed again.
    const key = `${step.id}/${mark}`
    if (!this.switched().includes(key)) this.switched.update((keys) => [...keys, key])
    this.updateStepAt(step.id, { [mark]: valueOf(event) })
  }

  setException(event: Event) {
    const exception = valueOf(event)
    this.updateProblem((problem) => ({ ...problem, exception }))
  }

  typeCount(field: Count, event: Event) {
    this.setCount(field, toNumber(valueOf(event)))
  }

  setCount(field: Count, count: number | null) {
    this.updateProblem((problem) => ({ ...problem, [field]: count }))
  }

  next() {
    this.show(nextQuestion(this.problem(), this.cursor()))
  }

  end() {
    const cursor = endOfSteps(this.cursor())
    this.leaveBlankStep()
    this.show(cursor)
  }

  previous() {
    const cursor = previousQuestion(this.problem(), this.cursor())
    if (this.question() === 'step-what') this.leaveBlankStep()
    if (cursor.stage === 'choose') this.back.emit()
    else this.show(cursor)
  }

  deleteStep() {
    const { problem, cursor } = withoutStep(this.problem(), this.cursor())
    this.visits.update((visit) => ({
      ...visit,
      cursor,
      problems: visit.problems.map((entry) => (entry.id === problem.id ? problem : entry)),
    }))
  }

  private tiles(options: DigOption[]): TileOption[] {
    return options.map(({ id, key, drawing }) => ({
      id,
      drawing,
      label: this.translation.t(key),
    }))
  }

  private leaveBlankStep() {
    const step = this.step()
    if (!step || !isBlank(step)) return
    this.updateProblem((problem) => ({
      ...problem,
      steps: problem.steps.filter((entry) => entry.id !== step.id),
    }))
  }

  private show(cursor: Cursor) {
    if (cursor.problem >= this.visit().problems.length) {
      this.finished.emit()
      return
    }
    this.visits.update((visit) => ({ ...visit, cursor }))
  }

  private setWait(waitMinutes: number) {
    this.updateStep(
      waitMinutes < HOUR_MINUTES ? { waitMinutes, customerWaiting: false } : { waitMinutes },
    )
  }

  /** Changes the step of this screen; the first answer of a new one creates it. */
  private updateStep(part: Partial<ProcessStep>) {
    const step = this.step()
    if (step) {
      this.updateStepAt(step.id, part)
      return
    }
    this.updateProblem((problem) => ({
      ...problem,
      steps: [...problem.steps, { ...newStep(), ...part }],
    }))
  }

  private updateStepAt(id: string, part: Partial<ProcessStep>) {
    this.updateProblem((problem) => ({
      ...problem,
      steps: problem.steps.map((step) => (step.id === id ? { ...step, ...part } : step)),
    }))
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
