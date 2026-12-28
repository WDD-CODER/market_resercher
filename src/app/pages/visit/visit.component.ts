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
import { Stage } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { VisitHeaderComponent } from '@shared/visit-header/visit-header.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'
import { BusinessComponent } from './business/business.component'
import { ChooseComponent } from './choose/choose.component'
import { ConflictDialogComponent } from './conflict-dialog/conflict-dialog.component'
import { DigComponent } from './dig/dig.component'
import { HuntComponent } from './hunt/hunt.component'
import { STAGE_PROGRESS } from './stage-progress'

/** The frame of an open visit: header, the page of the stage in the address, and the conflict question. */
@Component({
  selector: 'app-visit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BusinessComponent,
    ChooseComponent,
    ConflictDialogComponent,
    DigComponent,
    HuntComponent,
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

  readonly done = computed(() => {
    const stage = this.stage()
    return STAGE_PROGRESS[stage === 'tasks' ? 'report' : (stage as Stage)] ?? 0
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
      // The questions are set when the business page is left; before that there is nothing to ask.
      const early = (stage === 'hunt' || stage === 'choose') && !visit.prompts.length
      // The deep check needs the chosen problems.
      const unchosen = stage === 'dig' && !visit.problems.length
      if (known && !early && !unchosen) return
      const to = early ? 'business' : unchosen ? 'choose' : visit.cursor.stage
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
