import { HttpClient, HttpErrorResponse } from '@angular/common/http'
import { Injectable, inject, signal } from '@angular/core'
import { firstValueFrom } from 'rxjs'
import { environment } from '../../../environments/environment'
import { copyIds, hasUnsentCopy, removeCopy } from './visit-copies'

export type LoginResult = 'ok' | 'wrong' | 'locked' | 'offline'
export type RestoreResult = 'signed-in' | 'signed-out' | 'offline'
/** `unsent`: refused, answers are still waiting for the server (`auth.unsentChanges`). */
export type LogoutResult = 'ok' | 'unsent' | 'offline'

export const AUTH_URL = `${environment.apiUrl}/api/v1/auth`
const TIMEOUT_MS = 15000

/** The refresh token is an HttpOnly cookie the app cannot read; the access token lives in memory only. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient)
  private readonly token_ = signal<string | null>(null)
  private restoring: Promise<RestoreResult> | null = null

  readonly token = this.token_.asReadonly()

  async login(passcode: string): Promise<LoginResult> {
    try {
      this.token_.set(await this.askToken('login', { passcode }))
      return 'ok'
    } catch (error) {
      const { status } = error as HttpErrorResponse
      if (status === 401) return 'wrong'
      return status === 429 ? 'locked' : 'offline'
    }
  }

  /** Requests that fail at the same time share one refresh. */
  restore(): Promise<RestoreResult> {
    this.restoring ??= this.refresh().finally(() => (this.restoring = null))
    return this.restoring
  }

  async logout(): Promise<LogoutResult> {
    if (hasUnsentCopy()) return 'unsent'
    try {
      await firstValueFrom(
        this.http.post(`${AUTH_URL}/logout`, {}, { withCredentials: true, timeout: TIMEOUT_MS }),
      )
    } catch {
      return 'offline'
    }
    this.token_.set(null)
    copyIds().forEach(removeCopy)
    return 'ok'
  }

  private async refresh(): Promise<RestoreResult> {
    try {
      this.token_.set(await this.askToken('refresh', {}))
      return 'signed-in'
    } catch (error) {
      if ((error as HttpErrorResponse).status !== 401) return 'offline'
      this.token_.set(null)
      return 'signed-out'
    }
  }

  private async askToken(route: 'login' | 'refresh', body: object): Promise<string> {
    const reply = await firstValueFrom(
      this.http.post<{ accessToken: string }>(`${AUTH_URL}/${route}`, body, {
        withCredentials: true,
        timeout: TIMEOUT_MS,
      }),
    )
    return reply.accessToken
  }
}
