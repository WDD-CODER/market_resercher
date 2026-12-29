import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { RouterLink } from '@angular/router'
import { TextKey } from '@content/he'
import { AiService, AiSettings } from '@services/ai.service'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

const MODEL_TEXTS: Record<string, { name: TextKey; note: TextKey }> = {
  'claude-opus-5-6': { name: 'settings.opus', note: 'settings.opusNote' },
  'claude-sonnet-5-6': { name: 'settings.sonnet', note: 'settings.sonnetNote' },
}

const REASONS: Record<string, TextKey> = {
  off: 'settings.off',
  limit: 'settings.limit',
  bad_key: 'settings.badKey',
}

/** Dan picks the key and the model. Only the names of keys ever reach the app. */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, RouterLink, TranslatePipe],
  templateUrl: './settings.component.html',
  styleUrls: ['../../shared/screen.scss', '../../shared/error.scss', './settings.component.scss'],
})
export class SettingsComponent {
  private readonly ai = inject(AiService)

  private readonly settings_ = signal<AiSettings | null>(null)
  private readonly failed_ = signal(false)
  private readonly notice_ = signal<TextKey | null>(null)
  private readonly result_ = signal<{ key: TextKey; ok: boolean } | null>(null)
  private readonly busy_ = signal(false)

  readonly settings = this.settings_.asReadonly()
  readonly failed = this.failed_.asReadonly()
  readonly notice = this.notice_.asReadonly()
  readonly result = this.result_.asReadonly()
  readonly busy = this.busy_.asReadonly()
  readonly modelTexts = MODEL_TEXTS

  constructor() {
    void this.load()
  }

  async load() {
    this.failed_.set(false)
    try {
      this.settings_.set(await this.ai.settings())
    } catch {
      this.failed_.set(true)
    }
  }

  /** A tapped row is saved at once. */
  async choose(activeKey: string | null, model: string) {
    if (this.busy()) return
    this.busy_.set(true)
    this.notice_.set(null)
    this.result_.set(null)
    try {
      await this.ai.save(activeKey, model)
      this.settings_.update((settings) => settings && { ...settings, activeKey, model })
    } catch {
      this.notice_.set('settings.saveFailed')
    }
    this.busy_.set(false)
  }

  async test() {
    if (this.busy()) return
    this.busy_.set(true)
    this.result_.set(null)
    try {
      const { ok, reason } = await this.ai.test()
      this.result_.set({ ok, key: ok ? 'settings.ok' : (REASONS[reason] ?? 'settings.failed') })
    } catch {
      this.result_.set({ ok: false, key: 'settings.failed' })
    }
    // The test is a call of its own: the count moved.
    await this.load()
    this.busy_.set(false)
  }
}
