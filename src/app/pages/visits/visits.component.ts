import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core'
import { Router } from '@angular/router'
import { SwUpdate } from '@angular/service-worker'
import { TextKey } from '@content/he'
import { Stage } from '@models/visit.model'
import { AuthService } from '@services/auth.service'
import { TranslationService } from '@services/translation.service'
import type { VisitSummary } from '@services/visit-api.service'
import { VisitService } from '@services/visit.service'
import { ConfirmDialogComponent } from '@shared/confirm-dialog/confirm-dialog.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'
import { STAGE_PROGRESS } from '../visit/stage-progress'

interface Row {
  id: string
  name: string
  kind: string
  date: string
  stage: Stage
  done: number
  stageKey: TextKey
  ready: boolean
}

@Component({
  selector: 'app-visits',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, ConfirmDialogComponent, TranslatePipe],
  templateUrl: './visits.component.html',
  styleUrls: [
    '../../shared/screen.scss',
    '../../shared/progress-dots.scss',
    './visits.component.scss',
  ],
  host: {
    '(window:online)': 'setOnline(true)',
    '(window:offline)': 'setOnline(false)',
  },
})
export class VisitsComponent {
  private readonly visits = inject(VisitService)
  private readonly auth = inject(AuthService)
  private readonly router = inject(Router)
  private readonly translation = inject(TranslationService)
  private readonly updates = inject(SwUpdate, { optional: true })
  private left = false

  private readonly confirm = viewChild.required(ConfirmDialogComponent)

  private readonly list_ = signal<VisitSummary[]>([])
  private readonly state_ = signal<'loading' | 'error' | 'ready'>('loading')
  private readonly notice_ = signal<TextKey | null>(null)
  private readonly online_ = signal(navigator.onLine)
  private readonly creating_ = signal(false)
  readonly state = this.state_.asReadonly()
  readonly notice = this.notice_.asReadonly()
  readonly online = this.online_.asReadonly()
  readonly creating = this.creating_.asReadonly()
  readonly stages = [1, 2, 3, 4, 5]

  readonly rows = computed<Row[]>(() =>
    this.list_().map((visit) => ({
      id: visit.id,
      name: visit.businessName || this.translation.t('visits.new'),
      kind: visit.businessKind,
      date: this.dateText(visit.updatedAt),
      stage: visit.stage,
      done: STAGE_PROGRESS[visit.stage],
      stageKey: `stage.${visit.stage}`,
      ready: visit.stage === 'finding' || visit.stage === 'report' || visit.stage === 'result',
    })),
  )

  constructor() {
    const passed = this.router.currentNavigation()?.extras.state?.['notice'] as TextKey | undefined
    if (passed) this.notice_.set(passed)
    else if (this.visits.deletedElsewhere()) this.notice_.set('visit.deletedElsewhere')
    inject(DestroyRef).onDestroy(() => (this.left = true))
    void this.load().then(() => this.applyNewVersion())
  }

  reload() {
    location.reload()
  }

  /** A newer version of the app is applied here and only here: never during a visit. */
  private async applyNewVersion() {
    // A page no worker controls came straight from the server: it is the newest already.
    if (!this.updates?.isEnabled || !navigator.serviceWorker.controller) return
    await this.updates.checkForUpdate().catch(() => false)
    if (!this.stillOnList()) return
    const behind = await this.updates.activateUpdate().catch(() => false)
    if (behind && this.stillOnList()) this.reload()
  }

  private stillOnList(): boolean {
    return !this.left && !this.creating() && !this.router.currentNavigation()
  }

  async load() {
    this.state_.set('loading')
    try {
      this.list_.set(await this.visits.list())
      this.state_.set('ready')
    } catch {
      this.state_.set('error')
    }
  }

  setOnline(isOnline: boolean) {
    this.online_.set(isOnline)
  }

  async create() {
    if (this.creating()) return
    this.creating_.set(true)
    this.notice_.set(null)
    const visit = await this.visits.create()
    this.creating_.set(false)
    if (visit) await this.router.navigate(['/visit', visit.id, 'business'])
    else this.notice_.set('visits.needsConnection')
  }

  openBank() {
    void this.router.navigateByUrl('/bank')
  }

  openSettings() {
    void this.router.navigateByUrl('/settings')
  }

  open(row: Row) {
    // A conversation has its own result; every other ready visit has a report.
    const stage = row.ready && row.stage !== 'result' ? 'report' : row.stage
    void this.router.navigate(['/visit', row.id, stage])
  }

  async remove(row: Row) {
    if (!(await this.confirm().ask('visits.confirmDelete', { name: row.name }))) return
    this.notice_.set(null)
    try {
      await this.visits.remove(row.id)
      this.list_.update((list) => list.filter((visit) => visit.id !== row.id))
    } catch {
      this.notice_.set('visits.deleteFailed')
    }
  }

  async signOut() {
    const result = await this.auth.logout()
    if (result === 'ok') await this.router.navigateByUrl('/login')
    else this.notice_.set(result === 'unsent' ? 'auth.unsentChanges' : 'auth.logoutOffline')
  }

  private dateText(iso: string): string {
    const date = new Date(iso)
    const day = new Date()
    if (date.toDateString() === day.toDateString()) return this.translation.t('visits.today')
    day.setDate(day.getDate() - 1)
    if (date.toDateString() === day.toDateString()) return this.translation.t('visits.yesterday')
    return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })
  }
}
