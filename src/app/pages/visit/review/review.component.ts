import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core'
import { TextKey } from '@content/he'
import { findingAt, findingParts, openedFinding, rewrittenFinding } from '@domain/finding'
import { groupOf, rank } from '@domain/rank'
import { Finding, ProcessStep, Score, TaskGroup, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { ConfirmDialogComponent } from '@shared/confirm-dialog/confirm-dialog.component'
import { ProcessPathComponent } from '@shared/process-path/process-path.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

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
  imports: [ConfirmDialogComponent, ProcessPathComponent, TranslatePipe],
  templateUrl: './review.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/screen.scss',
    './review.component.scss',
  ],
})
export class ReviewComponent implements OnInit {
  private readonly visits = inject(VisitService)

  private readonly confirm = viewChild.required(ConfirmDialogComponent)

  visit = input.required<Visit>()

  back = output()
  shown = output()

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

  ngOnInit() {
    const finding = openedFinding(this.visit())
    // Nothing is saved when the finding stays as it was.
    if (JSON.stringify(finding) !== JSON.stringify(this.visit().finding)) this.setFinding(finding)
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
      return edited ? next : { ...next, finding: rewrittenFinding(next) }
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
    const problemId = this.problem()?.id
    this.visits.update((visit) => ({
      ...visit,
      problems: visit.problems.map((problem) =>
        problem.id === problemId
          ? {
              ...problem,
              steps: problem.steps.map((step) => (step.id === stepId ? { ...step, group } : step)),
            }
          : problem,
      ),
    }))
  }

  private setFinding(finding: Finding | null) {
    this.visits.update((visit) => ({ ...visit, finding }))
  }
}
