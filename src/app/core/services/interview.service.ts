import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { LAST_CHECK, roundRequest, talkRequest } from '@domain/interview'
import { Interview, TalkEntry, TalkResult } from '@models/interview.model'
import { Visit } from '@models/visit.model'
import { firstValueFrom } from 'rxjs'
import { environment } from '../../../environments/environment'

type NewEntry = Omit<TalkEntry, 'choice' | 'note'>

export interface TalkStart {
  kind: string
  area: string
  searchTopics: string[]
  understood: string
  questions: NewEntry[]
}

export interface TalkRound {
  questions: NewEntry[]
  insight: string
  clues: Record<string, unknown>[]
  theories: Record<string, unknown>[]
}

const URL = `${environment.apiUrl}/api/v1/interview`
// A little longer than the server's own limits, so that its answer arrives.
const SHORT_MS = 65000
const LONG_MS = 125000
/** The search began while the first questions were answered; it is waited for only this much longer. */
const BRIEF_MS = 15000

export const blankEntry = (entry: NewEntry): TalkEntry => ({ ...entry, choice: '', note: '' })

const insightEntry = (insight: string): TalkEntry => ({
  id: crypto.randomUUID(),
  part: 'check',
  question: insight,
  kind: 'choice',
  unit: '',
  choices: [],
  lens: '',
  from: '',
  purpose: '',
  choice: '',
  note: '',
})

/**
 * The AI side of the conversation. Every method gives `null` when there is no usable answer, and without the owner's
 * consent nothing is sent.
 */
@Injectable({ providedIn: 'root' })
export class InterviewService {
  private readonly http = inject(HttpClient)
  private readonly briefs = new Map<string, Promise<string>>()
  private readonly drafts = new Map<
    string,
    { telling: string; said: string[]; draft: Promise<TalkResult | null> }
  >()

  start(visit: Visit): Promise<TalkStart | null> {
    const { telling, area } = visit.interview ?? { telling: '', area: '' }
    return this.post<TalkStart>(visit, '/start', { telling, area }, SHORT_MS)
  }

  /** Reads about the trade while the owner answers. `done` gets the brief when it arrives. */
  research(visit: Visit, done: (brief: string) => void) {
    if (!visit.interview) return
    const { kind, area, searchTopics } = visit.interview
    const body = { kind, area, searchTopics }
    const reading = this.post<{ brief: string }>(visit, '/research', body, LONG_MS).then(
      (reply) => reply?.brief ?? '',
    )
    this.briefs.set(visit.id, reading)
    void reading.then((brief) => {
      // A newer search of the same visit stays waited for.
      if (this.briefs.get(visit.id) === reading) this.briefs.delete(visit.id)
      if (brief) done(brief)
    })
  }

  /** The brief that is still on its way, for a short while; without it the conversation goes on. */
  async waitForBrief(visitId: string): Promise<void> {
    const reading = this.briefs.get(visitId)
    if (!reading) return
    await Promise.race([reading, new Promise((resolve) => setTimeout(resolve, BRIEF_MS))])
  }

  /** The conversation with the next round in it. */
  async nextRound(visit: Visit): Promise<Interview | null> {
    const { interview } = visit
    if (!interview) return null
    const round = interview.round + 1
    const body = { visit: roundRequest(interview), round }
    const reply = await this.post<TalkRound>(visit, '/round', body, SHORT_MS)
    if (!reply) return null
    const { insight, clues, theories, questions } = reply
    return {
      ...interview,
      round,
      clues,
      theories,
      insights: insight ? [...interview.insights, insight] : interview.insights,
      entries: [
        ...interview.entries,
        ...(insight ? [insightEntry(insight)] : []),
        ...questions.map(blankEntry),
      ],
    }
  }

  /** Works the result out ahead, while the last questions are answered. */
  prepare(visit: Visit) {
    if (!visit.interview) return
    const request = talkRequest(visit.interview)
    const said = request.said.map((entry) => JSON.stringify(entry))
    const held = this.drafts.get(visit.id)
    if (held?.telling === request.telling && held.said.join() === said.join()) return
    const draft = this.post<TalkResult>(visit, '/draft', { visit: request }, LONG_MS)
    this.drafts.set(visit.id, { telling: request.telling, said, draft })
  }

  /** The checked result. A draft made before the last answers is used; the check sees those answers. */
  async result(visit: Visit): Promise<TalkResult | null> {
    const { interview, id } = visit
    if (!interview) return null
    const ahead = this.drafts.get(id)
    if (interview.round < LAST_CHECK || !this.grewFrom(visit)) this.prepare(visit)
    const isAhead = this.drafts.get(id) === ahead
    let draft = await this.takeDraft(id)
    // One made ahead may have failed in a moment without a connection; now that it is needed it is asked for again.
    if (!draft && isAhead) {
      this.prepare(visit)
      draft = await this.takeDraft(id)
    }
    if (!draft) return null
    const body = { visit: talkRequest(interview), draft }
    return this.post<TalkResult>(visit, '/result', body, SHORT_MS)
  }

  private async takeDraft(id: string): Promise<TalkResult | null> {
    const draft = await this.drafts.get(id)?.draft
    this.drafts.delete(id)
    return draft ?? null
  }

  /** Whether the draft that is held was made from these answers, with at most more of them after it. */
  private grewFrom({ id, interview }: Visit): boolean {
    const held = this.drafts.get(id)
    if (!held || !interview) return false
    const { telling, said } = talkRequest(interview)
    return (
      held.telling === telling &&
      held.said.every((entry, index) => entry === JSON.stringify(said[index]))
    )
  }

  private async post<T>(
    { business }: Visit,
    path: string,
    body: object,
    timeout: number,
  ): Promise<T | null> {
    if (!business.aiConsent) return null
    try {
      const sent = { ...body, consent: true }
      return await firstValueFrom(this.http.post<T>(`${URL}${path}`, sent, { timeout }))
    } catch {
      return null
    }
  }
}
