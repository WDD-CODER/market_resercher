import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { LAST_CHECK, talkRequest } from '@domain/interview'
import { Interview, TalkEntry, TalkResult } from '@models/interview.model'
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

const blank = (entry: NewEntry): TalkEntry => ({ ...entry, choice: '', note: '' })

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

/** The AI side of the conversation. Every method gives `null` when there is no usable answer. */
@Injectable({ providedIn: 'root' })
export class InterviewService {
  private readonly http = inject(HttpClient)
  private readonly briefs = new Map<string, Promise<string>>()
  private readonly drafts = new Map<
    string,
    { answers: string; draft: Promise<TalkResult | null> }
  >()

  async start(telling: string, area: string): Promise<TalkStart | null> {
    return this.post<TalkStart>('/start', { telling, area }, SHORT_MS)
  }

  /** Reads about the trade while the owner answers. `done` gets the brief when it arrives. */
  research(
    visitId: string,
    { kind, area, searchTopics }: Interview,
    done: (brief: string) => void,
  ) {
    const reading = this.post<{ brief: string }>(
      '/research',
      { kind, area, searchTopics },
      LONG_MS,
    ).then((reply) => reply?.brief ?? '')
    this.briefs.set(visitId, reading)
    void reading.then((brief) => {
      this.briefs.delete(visitId)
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
  async nextRound(interview: Interview): Promise<Interview | null> {
    const round = interview.round + 1
    const visit = talkRequest(interview)
    const reply = await this.post<TalkRound>('/round', { visit, round }, SHORT_MS)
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
        ...questions.map(blank),
      ],
    }
  }

  /** Works the result out ahead, while the last questions are answered. */
  prepare(visitId: string, interview: Interview) {
    const visit = talkRequest(interview)
    const answers = JSON.stringify(visit.said)
    if (this.drafts.get(visitId)?.answers === answers) return
    this.drafts.set(visitId, {
      answers,
      draft: this.post<TalkResult>('/draft', { visit }, LONG_MS),
    })
  }

  /** The checked result. A draft made before the last answers is used; the check sees those answers. */
  async result(visitId: string, interview: Interview): Promise<TalkResult | null> {
    if (interview.round < LAST_CHECK || !this.drafts.has(visitId)) this.prepare(visitId, interview)
    const draft = await this.drafts.get(visitId)?.draft
    this.drafts.delete(visitId)
    if (!draft) return null
    return this.post<TalkResult>('/result', { visit: talkRequest(interview), draft }, SHORT_MS)
  }

  private async post<T>(path: string, body: object, timeout: number): Promise<T | null> {
    try {
      return await firstValueFrom(this.http.post<T>(`${URL}${path}`, body, { timeout }))
    } catch {
      return null
    }
  }
}
