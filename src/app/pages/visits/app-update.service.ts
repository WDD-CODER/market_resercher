import { DOCUMENT, Injectable, inject } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { SwUpdate } from '@angular/service-worker'

/**
 * A newer version of the app is applied only when the visits list opens, never during a visit.
 * Created at start so that a version arriving during a visit is remembered.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly updates = inject(SwUpdate, { optional: true })
  private readonly document = inject(DOCUMENT)
  private ready = false

  constructor() {
    if (!this.updates?.isEnabled) return
    this.updates.versionUpdates.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event.type === 'VERSION_READY') this.ready = true
    })
  }

  /** `stillOnList` is asked after the wait: a visit opened meanwhile is never reloaded. */
  async apply(stillOnList: () => boolean): Promise<void> {
    if (!this.updates?.isEnabled) return
    const found = this.ready || (await this.updates.checkForUpdate().catch(() => false))
    if (found && stillOnList()) this.reload()
  }

  reload(): void {
    this.document.location.reload()
  }
}
