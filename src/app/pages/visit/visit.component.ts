import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  untracked,
  viewChild,
} from '@angular/core'
import { toSignal } from '@angular/core/rxjs-interop'
import { ActivatedRoute, Router } from '@angular/router'
import { TextKey } from '@content/he'
import { earlyTemplate } from '@domain/early-finding'
import { openedFinding } from '@domain/finding'
import {
  LAST_CHECK,
  canStopTalk,
  isAnswered,
  startsConversation,
  talkProgress,
} from '@domain/interview'
import { progressOf } from '@domain/progress'
import { Stage, Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { ConfirmDialogComponent } from '@shared/confirm-dialog/confirm-dialog.component'
import { VisitHeaderComponent } from '@shared/visit-header/visit-header.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'
import { ReportComponent } from '../report/report.component'
import { BusinessComponent } from './business/business.component'
import { ChooseComponent } from './choose/choose.component'
import { ConflictDialogComponent } from './conflict-dialog/conflict-dialog.component'
import { DigComponent } from './dig/dig.component'
import { EarlyFindingComponent } from './finding/early-finding.component'
import { FindingComponent } from './finding/finding.component'
import { HuntComponent } from './hunt/hunt.component'
import { KnowComponent } from './know/know.component'
import { ResultComponent } from './result/result.component'
import { ReviewComponent } from './review/review.component'
import { STAGE_PROGRESS } from './stage-progress'
import { TalkComponent } from './talk/talk.component'
import { TasksComponent } from './tasks/tasks.component'

/**
 * The finding of a deep check that was stopped: what was not said is marked, and wording Dan edited stays.
 * The problem does not count as checked, so that it can be chosen again and finished.
 */
function partialVisit(visit: Visit, problemId: string): Visit {
  const problems = visit.problems.map((problem) =>
    problem.id === problemId
      ? {
          ...problem,
          steps: problem.steps.filter((step) => step.text.trim()),
          // A problem of the old deep check has none; with it, it is not taken for a checked one.
          told: problem.told ?? problem.trigger,
        }
      : problem,
  )
  const next = { ...visit, problems }
  const finding = openedFinding(next)
  const stopped = finding?.problemId === problemId
  return { ...next, finding: finding && (stopped ? { ...finding, partial: true } : finding) }
}

/** Whether a deep check was finished; it is the result, and no preliminary finding takes its place. */
function hasCheck({ finding, problems }: Visit): boolean {
  return !!finding || problems.some((p) => p.steps.length > 0 && !!p.owner && !!p.access)
}

/** The pages that ask; stopping is offered on them, and arriving on one ends a stop. */
const QUESTION_STAGES = ['know', 'hunt', 'choose', 'dig']

/** The frame of an open visit: header, the page of the stage in the address, and the conflict question. */
@Component({
  selector: 'app-visit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BusinessComponent,
    ChooseComponent,
    ConfirmDialogComponent,
    ConflictDialogComponent,
    DigComponent,
    EarlyFindingComponent,
    FindingComponent,
    HuntComponent,
    KnowComponent,
    ReportComponent,
    ResultComponent,
    ReviewComponent,
    TalkComponent,
    TasksComponent,
    TranslatePipe,
    VisitHeaderComponent,
  ],
  templateUrl: './visit.component.html',
  styleUrl: './visit.component.scss',
})
export class VisitComponent {
  protected readonly visits = inject(VisitService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly translation = inject(TranslationService)

  private readonly params = toSignal(this.route.paramMap, { requireSync: true })
  private destroyed = false
  private readonly confirm = viewChild(ConfirmDialogComponent)

  readonly id = computed(() => this.params().get('id') ?? '')
  readonly stage = computed<string>(
    () => this.params().get('stage') ?? this.route.snapshot.data['stage'] ?? '',
  )

  /** The open visit, once it is the one in the address. */
  readonly visit = computed(() => {
    const visit = this.visits.visit()
    return visit?.id === this.id() ? visit : null
  })

  readonly progress = computed(() => {
    const visit = this.visit()
    if (!visit) return null
    const stage = this.stage() === 'tasks' ? 'report' : (this.stage() as Stage)
    return progressOf({ ...visit, cursor: { ...visit.cursor, stage } })
  })

  readonly note = computed(() => {
    const visit = this.visit()
    const progress = this.progress()
    if (!visit || !progress) return ''
    if (visit.stoppedAt) return this.translation.t('progress.stoppedNote')
    if (progress.part === 'ask') return this.translation.t('progress.askNote')
    if (progress.part !== 'check') return ''
    if (progress.now === progress.total) return this.translation.t('progress.lastNote')
    return visit.problems[Math.min(visit.cursor.problem, visit.problems.length - 1)]?.title ?? ''
  })

  /** From the first confirmed summary on, which is when the questions are set; a conversation after two answers. */
  readonly canStop = computed(() => {
    const visit = this.visit()
    if (this.stage() === 'talk') {
      const interview = visit?.interview
      return !!interview && visit.cursor.question !== 'tell' && canStopTalk(interview)
    }
    return QUESTION_STAGES.includes(this.stage()) && !!visit?.prompts.length
  })

  private readonly visitId = computed(() => this.visit()?.id)

  constructor() {
    // Back on a question, by the button or by the browser: the visit is no longer stopped.
    effect(() => {
      const asking = QUESTION_STAGES.includes(this.stage())
      if (!this.visitId() || !asking) return
      untracked(() => this.goOn())
    })
    effect(() => {
      const id = this.id()
      untracked(() => void this.load(id))
    })
    effect(() => {
      const visit = this.visit()
      const stage = this.stage()
      if (!visit) return
      const known = stage === 'tasks' || Object.hasOwn(STAGE_PROGRESS, stage)
      // The questions are set when the summary is confirmed; before that there is nothing to ask.
      const early = (stage === 'hunt' || stage === 'choose') && !visit.prompts.length
      // The deep check and everything after it need the chosen problems.
      const shows = stage === 'finding' || stage === 'tasks' || stage === 'report'
      const unchosen = (stage === 'dig' || stage === 'review' || shows) && !visit.problems.length
      // The finding words itself; the pages after it need it.
      const unworded = (stage === 'tasks' || stage === 'report') && !visit.finding
      // A preliminary finding needs no checked problem.
      const stopped = !!visit.stoppedAt && (stage === 'finding' || stage === 'report')
      // The conversation is only with consent; its result needs the questions, unless it was made already.
      const { aiConsent } = visit.business
      const talkless = stage === 'talk' && !aiConsent
      const made = !!visit.interview?.result
      const resultless =
        stage === 'result' && !made && !(aiConsent && visit.interview?.entries.length)
      const shut = early || talkless || resultless
      if (known && !shut && (stopped || (!unchosen && !unworded))) return
      const start = visit.profile ? 'know' : 'business'
      const to = early
        ? start
        : talkless
          ? 'business'
          : resultless
            ? aiConsent
              ? 'talk'
              : 'business'
            : unchosen
              ? 'choose'
              : unworded
                ? 'finding'
                : visit.cursor.stage
      untracked(() => void this.router.navigate(['/visit', visit.id, to], { replaceUrl: true }))
    })
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true
      this.visits.close()
    })
  }

  go(stage: Stage) {
    this.visits.update((visit) => ({ ...visit, cursor: { ...visit.cursor, stage } }))
    void this.router.navigate(['/visit', this.id(), stage])
  }

  /** Past the business's details: with AI a new visit is a conversation, otherwise the six subjects. */
  start() {
    const visit = this.visits.visit()
    if (!visit) return
    if (visit.prompts.length) return this.go('hunt')
    if (!startsConversation(visit)) return this.go('know')
    this.visits.update((now) => ({
      ...now,
      cursor: { ...now.cursor, prompt: 0, question: 'tell' },
    }))
    this.go('talk')
  }

  /** The conversation could not begin: the six subjects, from the first. */
  general() {
    this.visits.update((visit) => ({ ...visit, cursor: { ...visit.cursor, question: '0' } }))
    this.go('know')
  }

  /** Back to the open question; when all rounds were asked, to the first one left without an answer. */
  moreTalk() {
    this.visits.update((visit) => {
      const { interview, cursor } = visit
      if (!interview || interview.round < LAST_CHECK) return visit
      const open = interview.entries.findIndex((entry) => !isAnswered(entry))
      return open < 0 ? visit : { ...visit, cursor: { ...cursor, prompt: open, question: '' } }
    })
    this.go('talk')
  }

  /** Ends the conversation with a result from what was answered. */
  private async stopTalk() {
    const interview = this.visit()?.interview
    if (!interview) return
    const { total } = talkProgress(interview, interview.entries.length - 1)
    const n = interview.entries.filter((entry) => entry.part === 'ask' && isAnswered(entry)).length
    const yes = await this.confirm()?.ask(
      'stop.title',
      { n, total },
      { yes: 'stop.yes', no: 'stop.no', lines: ['stop.answered', 'talk.stopFrom', 'stop.return'] },
    )
    if (yes && this.stage() === 'talk') this.go('result')
  }

  async stop() {
    if (this.stage() === 'talk') return this.stopTalk()
    const open = this.visit()
    const progress = this.progress()
    if (!open || !progress) return
    const answered = { n: open.hunt.length, total: progress.total }
    // What the stop will make: a preliminary finding, unless a deep check already gives one.
    const from: TextKey[] = hasCheck(open) ? [] : ['stop.from']
    const yes = await this.confirm()?.ask('stop.title', answered, {
      yes: 'stop.yes',
      no: 'stop.no',
      lines:
        progress.part === 'ask'
          ? ['stop.answered', ...from, 'stop.return']
          : [...from, 'stop.return'],
    })
    const visit = this.visit()
    if (!yes || !visit) return

    const stage = this.stage() as Stage
    const index = Math.min(visit.cursor.problem, visit.problems.length - 1)
    const problem = stage === 'dig' ? visit.problems[index] : undefined
    // A deep check that already has steps is enough for a finding of its own.
    if (problem?.steps.some((step) => step.text.trim())) {
      this.visits.update((current) => partialVisit(current, problem.id))
    } else if (!hasCheck(visit)) {
      this.visits.update((current) => ({
        ...current,
        stoppedAt: { ...current.cursor, stage },
        early: earlyTemplate(current),
      }))
    }
    this.go('finding')
  }

  /** Back to the question that was open. */
  more() {
    const stoppedAt = this.visit()?.stoppedAt
    if (!stoppedAt) return
    this.visits.update((visit) => ({ ...visit, cursor: stoppedAt }))
    void this.router.navigate(['/visit', this.id(), stoppedAt.stage])
  }

  private goOn() {
    if (!this.visit()?.stoppedAt) return
    this.visits.update((visit) => {
      // The browser's back button leaves the finding in the cursor; the visit is on this question.
      const next = { ...visit, cursor: { ...visit.cursor, stage: this.stage() as Stage } }
      delete next.stoppedAt
      delete next.early
      return next
    })
  }

  /** The task list is no stage of its own: the visit stays where it was. */
  toTasks() {
    void this.router.navigate(['/visit', this.id(), 'tasks'])
  }

  toList() {
    void this.router.navigateByUrl('/')
  }

  private async load(id: string) {
    const result = await this.visits.open(id)
    if (this.destroyed || id !== this.id() || result === 'ok') return
    const notice: TextKey = result === 'missing' ? 'visit.missing' : 'visit.offline'
    await this.router.navigate(['/'], { state: { notice }, replaceUrl: true })
  }
}
