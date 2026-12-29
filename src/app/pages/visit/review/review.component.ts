import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { TextKey } from '@content/he'
import {
  findingAt,
  findingParts,
  keptFinding,
  openedFinding,
  rewrittenFinding,
  wordedVisit,
} from '@domain/finding'
import { groupOf, rank } from '@domain/rank'
import { SOLUTIONS, SOLUTION_KEYS, solutionOf } from '@domain/solution'
import { Finding, ProcessStep, Score, Solution, TaskGroup, Visit } from '@models/visit.model'
import { AiService } from '@services/ai.service'
import { VisitService } from '@services/visit.service'
import { ConfirmDialogComponent } from '@shared/confirm-dialog/confirm-dialog.component'
import { ProcessPathComponent } from '@shared/process-path/process-path.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { AiWaitComponent } from '../ai-wait/ai-wait.component'

type ScoreField = 'ease' | 'info' | 'safety'
type TextField = 'headline' | 'before' | 'after'

const LABELS: Record<ScoreField | TextField, TextKey> = {
  headline: 'review.headline',
  before: 'review.before',
  after: 'review.after',
  ease: 'review.ease',
  info: 'review.info',
  safety: 'review.safety',
}

const GROUP_LABELS: Record<TaskGroup, TextKey> = {
  now: 'group.now',
  prepare: 'group.prepare',
  people: 'group.people',
}

/** Dan corrects the wording, the scores and the sorting before the customer looks. */
@Component({
  selector: 'app-review',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HelpComponent,
    AiWaitComponent,
    ConfirmDialogComponent,
    ProcessPathComponent,
    TranslatePipe,
  ],
  templateUrl: './review.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/screen.scss',
    './review.component.scss',
  ],
  host: { class: 'quiet' },
})
export class ReviewComponent implements OnInit {
  private readonly visits = inject(VisitService)
  private readonly ai = inject(AiService)

  private readonly confirm = viewChild.required(ConfirmDialogComponent)

  visit = input.required<Visit>()

  back = output()
  shown = output()

  private readonly waiting_ = signal(false)
  private readonly aiOn_ = signal(false)
  readonly waiting = this.waiting_.asReadonly()
  /** False without consent and when the AI is switched off: then there is nothing to reword with. */
  readonly aiOn = this.aiOn_.asReadonly()
  private attempt = 0

  constructor() {
    // An answer that arrives after the page was left changes nothing.
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

  readonly textFields: TextField[] = ['headline', 'before', 'after']
  readonly labels = LABELS
  readonly groupLabels = GROUP_LABELS
  readonly scoreFields: ScoreField[] = ['ease', 'info', 'safety']
  readonly scores: Score[] = [1, 2, 3]
  readonly groups: TaskGroup[] = ['now', 'prepare', 'people']

  readonly ranked = computed(() => rank(this.visit().problems, this.visit().business))
  readonly problem = computed(() => findingParts(this.visit())?.problem ?? null)

  private readonly problemId = computed(() => this.problem()?.id)
  /** The tapped step of the path; forgotten when the finding moves to another problem. */
  private readonly tappedId = linkedSignal<string | undefined, string | null>({
    source: this.problemId,
    computation: () => null,
  })
  readonly tapped = computed<ProcessStep | null>(
    () => this.problem()?.steps.find((step) => step.id === this.tappedId()) ?? null,
  )
  readonly tappedGroup = computed(() => {
    const step = this.tapped()
    const problem = this.problem()
    return step && problem ? groupOf(step, problem) : null
  })

  readonly solutions = SOLUTIONS
  readonly solutionKeys = SOLUTION_KEYS
  readonly tappedSolution = computed(() => {
    const step = this.tapped()
    const problem = this.problem()
    return step && problem ? solutionOf(step, problem) : null
  })

  ngOnInit() {
    const finding = openedFinding(this.visit())
    const { aiConsent } = this.visit().business
    if (aiConsent) void this.ai.isOn().then((on) => this.aiOn_.set(on))
    // The first wording of a visit with consent comes from the AI.
    if (aiConsent && finding && !this.visit().finding) void this.word(true)
    // Nothing is saved when the finding stays as it was.
    else if (JSON.stringify(finding) !== JSON.stringify(this.visit().finding)) {
      this.setFinding(finding)
    }
  }

  /** New wording from the AI; text Dan edited is replaced only when he says so. */
  async reword() {
    if (this.visit().finding?.edited && !(await this.confirm().ask('review.replaceWording'))) return
    await this.word(false)
  }

  continueWithoutWaiting() {
    this.attempt++
    this.waiting_.set(false)
    if (!this.visit().finding) this.setFinding(openedFinding(this.visit()))
  }

  /** `first` also takes the proposed scores, and falls back to the fixed wording. */
  private async word(first: boolean) {
    const attempt = ++this.attempt
    this.waiting_.set(true)
    const wording = await this.ai.finding(this.visit())
    if (attempt !== this.attempt) return
    this.waiting_.set(false)
    if (wording) this.visits.update((visit) => wordedVisit(visit, wording, first))
    else if (first) this.setFinding(openedFinding(this.visit()))
  }

  async setScore(id: string, field: ScoreField, score: Score) {
    if (this.visit().problems.find((problem) => problem.id === id)?.[field] === score) return
    const edited = this.visit().finding?.edited ?? false
    this.visits.update((visit) => {
      const next = {
        ...visit,
        problems: visit.problems.map((problem) =>
          problem.id === id ? { ...problem, [field]: score } : problem,
        ),
      }
      return edited ? next : { ...next, finding: keptFinding(next) }
    })
    if (!edited || !(await this.confirm().ask('review.updateWording'))) return
    this.visits.update((visit) => ({ ...visit, finding: rewrittenFinding(visit) }))
  }

  setText(field: TextField, event: Event) {
    const value = (event.target as HTMLTextAreaElement).value
    const finding = this.visit().finding
    if (finding) this.setFinding({ ...finding, [field]: value, edited: true })
  }

  tap(id: string) {
    this.tappedId.set(id)
  }

  setProblemStep(stepId: string) {
    this.setFinding(findingAt(this.visit(), stepId))
  }

  setGroup(stepId: string, group: TaskGroup) {
    this.changeStep(stepId, { group })
  }

  setSolution(stepId: string, solution: Solution) {
    this.changeStep(stepId, { solution })
  }

  private changeStep(stepId: string, change: Partial<ProcessStep>) {
    const problemId = this.problem()?.id
    this.visits.update((visit) => ({
      ...visit,
      problems: visit.problems.map((problem) =>
        problem.id === problemId
          ? {
              ...problem,
              steps: problem.steps.map((step) =>
                step.id === stepId ? { ...step, ...change } : step,
              ),
            }
          : problem,
      ),
    }))
  }

  private setFinding(finding: Finding | null) {
    this.visits.update((visit) => ({ ...visit, finding }))
  }
}
