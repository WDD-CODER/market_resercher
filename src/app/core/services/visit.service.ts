import { HttpErrorResponse } from '@angular/common/http'
import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core'
import { Router } from '@angular/router'
import { Visit } from '@models/visit.model'
import type { SaveState } from '../../shared/visit-header/visit-header.component'
import { AuthService } from './auth.service'
import { VisitApiService, VisitSummary } from './visit-api.service'
import { VisitCopy, copyIds, readCopy, removeCopy, writeCopy } from './visit-copies'

/** A visit this service still answers for: the open one, or one with changes the server does not have. */
interface Entry {
  id: string
  copy: VisitCopy
  /** The `mutationId` this tab last read or wrote; another one in storage was written by another tab. */
  known: string
  /** The other version, while the user has not chosen between the two. */
  other: VisitCopy | null
  /** The server refused the content; it is sent again only after the next change. */
  refused: boolean
}

const SEND_AFTER_MS = 400
const RETRY_AFTER_MS = [2000, 5000, 15000, 30000]

@Injectable({ providedIn: 'root' })
export class VisitService {
  private readonly api = inject(VisitApiService)
  private readonly auth = inject(AuthService)
  private readonly router = inject(Router)

  private readonly visit_ = signal<Visit | null>(null)
  private readonly saveState_ = signal<SaveState>('saved')
  private readonly conflict_ = signal<Visit | null>(null)
  private readonly deletedElsewhere_ = signal(false)

  readonly visit = this.visit_.asReadonly()
  readonly saveState = this.saveState_.asReadonly()
  /** The version saved elsewhere, until `keepMine()` or `takeTheirs()`. */
  readonly conflict = this.conflict_.asReadonly()
  readonly deletedElsewhere = this.deletedElsewhere_.asReadonly()

  private readonly entries = new Map<string, Entry>()
  private openId: string | null = null
  private opening = 0
  private busy = false
  private failures = 0
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    // Answers left unsent by an earlier run of the app.
    for (const id of copyIds()) {
      const copy = readCopy(id)
      if (copy?.sent === false) this.entries.set(id, this.newEntry(id, copy))
    }

    const retryNow = () => this.retryNow()
    window.addEventListener('online', retryNow)
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('online', retryNow)
      clearTimeout(this.timer)
    })
    effect(() => {
      if (this.auth.token()) untracked(retryNow)
    })
    if (this.entries.size) this.schedule(0)
  }

  /** A new visit is opened only once the server has it; `null` without a connection. */
  async create(): Promise<Visit | null> {
    this.deletedElsewhere_.set(false)
    const visit = emptyVisit()
    const mutationId = crypto.randomUUID()
    try {
      const saved = await this.api.save(visit, 0, mutationId)
      const made = { ...visit, ...saved }
      const entry = this.newEntry(made.id, {
        visit: made,
        baseRevision: saved.revision,
        mutationId,
        sent: true,
      })
      this.write(entry)
      this.show(entry)
      return made
    } catch {
      return null
    }
  }

  list(): Promise<VisitSummary[]> {
    return this.api.list()
  }

  /** Removes the visit from the server and from this tablet; fails without a connection. */
  async remove(id: string): Promise<void> {
    await this.api.remove(id)
    if (this.openId === id) this.openId = null
    this.forget(id)
    this.publish()
  }

  /** Unsent changes on the tablet come first, then the server; without a connection any copy will do. */
  async open(id: string): Promise<'ok' | 'missing' | 'offline'> {
    const request = ++this.opening
    this.deletedElsewhere_.set(false)
    const stored = readCopy(id)
    const held = this.entries.get(id)
    const local =
      stored && held?.copy.mutationId === stored.mutationId
        ? held
        : stored && this.newEntry(id, stored)

    if (local && !local.copy.sent) return this.show(local)
    if (held && !held.copy.sent) return this.show(held)

    try {
      const visit = await this.api.get(id)
      if (request !== this.opening) return 'ok'
      // An answer given while the reply was on its way stays.
      const answered = this.entries.get(id)
      if (answered && !answered.copy.sent) return this.show(answered)
      const copy = {
        visit,
        baseRevision: visit.revision,
        mutationId: crypto.randomUUID(),
        sent: true,
      }
      const entry = this.newEntry(id, copy)
      this.write(entry)
      return this.show(entry)
    } catch (error) {
      if ((error as HttpErrorResponse).status === 404) {
        this.forget(id)
        return 'missing'
      }
      return local && request === this.opening ? this.show(local) : 'offline'
    }
  }

  update(change: (v: Visit) => Visit): void {
    const entry = this.openEntry()
    if (!entry) return

    const stored = readCopy(entry.id)
    if (!entry.other && stored && !stored.sent && stored.mutationId !== entry.known)
      entry.other = stored

    entry.copy = {
      ...entry.copy,
      visit: change(entry.copy.visit),
      mutationId: crypto.randomUUID(),
      sent: false,
    }
    entry.refused = false
    // Another tab's unsent answers are never written over before the choice.
    this.writeIfMine(entry)
    this.publish()
    if (!this.failures) this.schedule(SEND_AFTER_MS)
  }

  close(): void {
    const entry = this.openEntry()
    this.openId = null
    this.opening++
    if (entry?.copy.sent && !entry.other) this.forget(entry.id, entry.known)
    this.publish()
  }

  keepMine(): void {
    const entry = this.openEntry()
    if (!entry?.other) return
    const { visit } = entry.copy
    const mutationId = crypto.randomUUID()
    entry.copy = { visit, baseRevision: entry.other.baseRevision, mutationId, sent: false }
    entry.other = null
    this.write(entry)
    this.publish()
    this.retryNow()
  }

  takeTheirs(): void {
    const entry = this.openEntry()
    if (!entry?.other) return
    entry.copy = entry.other
    entry.other = null
    this.write(entry)
    this.publish()
    this.retryNow()
  }

  private newEntry(id: string, copy: VisitCopy): Entry {
    return { id, copy, known: copy.mutationId, other: null, refused: false }
  }

  private openEntry(): Entry | undefined {
    return this.openId ? this.entries.get(this.openId) : undefined
  }

  private show(entry: Entry): 'ok' {
    const previous = this.openEntry()
    if (previous && previous.id !== entry.id) this.close()
    this.entries.set(entry.id, entry)
    this.openId = entry.id
    this.publish()
    if (!entry.copy.sent && !this.failures) this.schedule(0)
    return 'ok'
  }

  private publish(): void {
    const entry = this.openEntry()
    this.visit_.set(entry?.copy.visit ?? null)
    this.conflict_.set(entry?.other?.visit ?? null)
    if (!entry) this.saveState_.set('saved')
    else if (this.failures || entry.refused || entry.other) this.saveState_.set('offline')
    else this.saveState_.set(entry.copy.sent ? 'saved' : 'saving')
  }

  private write(entry: Entry): void {
    writeCopy(entry.id, entry.copy)
    entry.known = entry.copy.mutationId
  }

  private writeIfMine(entry: Entry): void {
    const stored = readCopy(entry.id)
    if (!stored || stored.sent || stored.mutationId === entry.known) this.write(entry)
  }

  /** Lets a visit go; a copy that another tab has written since stays. */
  private forget(id: string, known?: string): void {
    this.entries.delete(id)
    const stored = readCopy(id)
    if (!known || stored?.mutationId === known || stored?.sent) removeCopy(id)
  }

  private schedule(delay: number): void {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.send(), delay)
  }

  private retryNow(): void {
    clearTimeout(this.timer)
    void this.send()
  }

  private nextToSend(): Entry | undefined {
    const waiting = [...this.entries.values()].filter((e) => !e.copy.sent && !e.other && !e.refused)
    return waiting.find((e) => e.id === this.openId) ?? waiting[0]
  }

  /** One request at a time. */
  private async send(): Promise<void> {
    if (this.busy) return
    const entry = this.nextToSend()
    if (!entry) {
      // Nothing is waiting any more, so no retry is running either.
      this.failures = 0
      this.publish()
      return
    }

    this.busy = true
    const { visit, mutationId, baseRevision } = entry.copy
    const sending = entry.copy.sending ?? { visit, mutationId }
    entry.copy = { ...entry.copy, sending }
    this.writeIfMine(entry)

    try {
      const saved = await this.api.save(sending.visit, baseRevision, sending.mutationId)
      this.failures = 0
      this.accept(entry, sending.mutationId, saved.revision, saved.updatedAt)
    } catch (error) {
      this.reject(entry, sending.mutationId, error as HttpErrorResponse)
    }
    this.busy = false
    this.publish()
    if (!this.failures && this.nextToSend()) this.schedule(SEND_AFTER_MS)
  }

  private accept(entry: Entry, mutationId: string, revision: number, updatedAt: string): void {
    if (this.entries.get(entry.id) !== entry) return
    const { copy } = entry
    entry.copy = {
      visit: { ...copy.visit, revision, updatedAt },
      baseRevision: revision,
      mutationId: copy.mutationId,
      sent: copy.mutationId === mutationId,
    }
    this.writeIfMine(entry)
    if (entry.copy.sent && entry.id !== this.openId) this.forget(entry.id, entry.known)
  }

  private reject(entry: Entry, mutationId: string, error: HttpErrorResponse): void {
    if (this.entries.get(entry.id) !== entry) return

    if (error.status === 0 || error.status >= 500) {
      this.schedule(RETRY_AFTER_MS[Math.min(this.failures, RETRY_AFTER_MS.length - 1)])
      this.failures++
      return
    }
    // Signed out: the copy waits, and the next sign-in sends it.
    if (error.status === 401) {
      this.failures++
      return
    }

    this.failures = 0
    if (error.status === 409) {
      const visit: Visit = error.error.current
      entry.other = {
        visit,
        baseRevision: visit.revision,
        mutationId: crypto.randomUUID(),
        sent: true,
      }
      entry.copy = { ...entry.copy, sending: undefined }
      this.writeIfMine(entry)
    } else if (error.status === 404) {
      const wasOpen = entry.id === this.openId
      this.forget(entry.id)
      if (!wasOpen) return
      this.openId = null
      this.deletedElsewhere_.set(true)
      void this.router.navigateByUrl('/')
    } else {
      // The refused content is never sent again; an answer given since then is.
      entry.copy = { ...entry.copy, sending: undefined }
      entry.refused = entry.copy.mutationId === mutationId
      this.writeIfMine(entry)
    }
  }
}

function emptyVisit(): Visit {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    revision: 0,
    createdAt: now,
    updatedAt: now,
    lang: 'he',
    cursor: { stage: 'business', prompt: 0, problem: 0, step: 0, question: '' },
    business: {
      name: '',
      contact: '',
      phone: '',
      kind: '',
      people: null,
      tools: [],
      averageSale: null,
      hourlyCost: null,
      aiConsent: false,
    },
    profile: null,
    prompts: [],
    hunt: [],
    problems: [],
    finding: null,
  }
}
