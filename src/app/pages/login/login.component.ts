import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { Router } from '@angular/router'
import { TextKey } from '@content/he'
import { AuthService, LoginResult } from '@services/auth.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

const ERRORS: Record<Exclude<LoginResult, 'ok'>, TextKey> = {
  wrong: 'login.wrong',
  locked: 'login.locked',
  offline: 'login.offline',
}

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, DrawingComponent, TranslatePipe],
  templateUrl: './login.component.html',
  styleUrls: ['../../shared/field.scss', '../../shared/error.scss', './login.component.scss'],
})
export class LoginComponent {
  private readonly auth = inject(AuthService)
  private readonly router = inject(Router)

  private readonly passcode_ = signal('')
  private readonly error_ = signal<TextKey | null>(null)
  private readonly busy_ = signal(false)
  readonly passcode = this.passcode_.asReadonly()
  readonly error = this.error_.asReadonly()
  readonly busy = this.busy_.asReadonly()

  onInput(event: Event) {
    this.passcode_.set((event.target as HTMLInputElement).value)
    this.error_.set(null)
  }

  async signIn(event: Event) {
    event.preventDefault()
    if (!this.passcode() || this.busy()) return
    this.busy_.set(true)
    this.error_.set(null)
    const result = await this.auth.login(this.passcode())
    this.busy_.set(false)
    if (result === 'ok') await this.router.navigateByUrl('/')
    else this.error_.set(ERRORS[result])
  }
}
