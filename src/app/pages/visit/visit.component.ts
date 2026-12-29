import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core'
import { toSignal } from '@angular/core/rxjs-interop'
import { ActivatedRoute, Router } from '@angular/router'
import { TextKey } from '@content/he'
import { progressOf } from '@domain/progress'
import { Stage } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { VisitHeaderComponent } from '@shared/visit-header/visit-header.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'
import { ReportComponent } from '../report/report.component'
import { BusinessComponent } from './business/business.component'
import { ChooseComponent } from './choose/choose.component'
import { ConflictDialogComponent } from './conflict-dialog/conflict-dialog.component'
import { DigComponent } from './dig/dig.component'
import { FindingComponent } from './finding/finding.component'
import { HuntComponent } from './hunt/hunt.component'
import { KnowComponent } from './know/know.component'
import { ReviewComponent } from './review/review.component'
import { STAGE_PROGRESS } from './stage-progress'
import { TasksComponent } from './tasks/tasks.component'

/** The frame of an open visit: header, the page of the stage in the address, and the conflict question. */
@Component({
  selector: 'app-visit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BusinessComponent,
    ChooseComponent,
    ConflictDialogComponent,
    DigComponent,
    FindingComponent,
    HuntComponent,
    KnowComponent,
    ReportComponent,
    ReviewComponent,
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

  constructor() {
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
      if (known && !early && !unchosen && !unworded) return
      const start = visit.profile ? 'know' : 'business'
      const to = early ? start : unchosen ? 'choose' : unworded ? 'finding' : visit.cursor.stage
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
