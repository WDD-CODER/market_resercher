import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { describeBusiness, ownWords, profileOf } from '@domain/profile'
import { rank } from '@domain/rank'
import { Business, FactId, Gap, HuntPrompt, Score, Visit } from '@models/visit.model'
import { firstValueFrom } from 'rxjs'
import { environment } from '../../../environments/environment'

export interface AiSettings {
  keyNames: string[]
  activeKey: string | null
  model: string
  models: string[]
  usedToday: number
  dailyLimit: number
}

export interface AiTest {
  ok: boolean
  reason: string
}

/** The wording of a finding and the proposed scores of its problem. */
export interface AiWording {
  headline: string
  before: string
  after: string
  sources: string[]
  scores: { ease: Score; info: Score; safety: Score }
  problemTitle: string
}

/** How each subject was understood, and the questions about what is missing. */
export interface AiUnderstanding {
  summaries: { id: FactId; text: string; understood: boolean }[]
  gaps: Omit<Gap, 'choice'>[]
}

const AI_URL = `${environment.apiUrl}/api/v1/ai`
const SETTINGS_URL = `${environment.apiUrl}/api/v1/settings`
// A little longer than the server's own limits, so that its answer arrives.
const UNDERSTANDING_MS = 70000
const QUESTIONS_MS = 50000
const FINDING_MS = 25000
const SETTINGS_MS = 20000

/** The AI routes of the server. Without consent nothing is sent; `null` means: use the fixed wording. */
@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly http = inject(HttpClient)

  /** The six subjects summed up; only what the owner said or corrected about them is sent. */
  async know(visit: Visit): Promise<AiUnderstanding | null> {
    const { aiConsent, people, tools } = visit.business
    if (!aiConsent) return null
    const facts = profileOf(visit).facts.map((fact) => ({
      id: fact.id,
      answer: fact.confirmed ? fact.summary : ownWords(fact, tools),
      unknown: fact.unknown,
    }))
    try {
      return await firstValueFrom(
        this.http.post<AiUnderstanding>(
          `${AI_URL}/know`,
          { facts, people },
          { timeout: UNDERSTANDING_MS },
        ),
      )
    } catch {
      return null
    }
  }

  /** The ten questions worded for this business. */
  async prompts(business: Business): Promise<HuntPrompt[] | null> {
    if (!business.aiConsent) return null
    const { kind, people, tools } = business
    try {
      const reply = await firstValueFrom(
        this.http.post<{ prompts: HuntPrompt[] }>(
          `${AI_URL}/prompts`,
          { kind, people, tools },
          { timeout: QUESTIONS_MS },
        ),
      )
      return reply.prompts
    } catch {
      return null
    }
  }

  /** The finding about the problem that ranks first. */
  async finding(visit: Visit): Promise<AiWording | null> {
    if (!visit.business.aiConsent) return null
    const body = {
      kind: describeBusiness(visit),
      problems: rank(visit.problems, visit.business).map((entry) => entry.problem),
      // The words of the chosen answer, not its id.
      hunt: visit.hunt.map((answer) => ({
        ...answer,
        choice:
          visit.prompts
            .find((prompt) => prompt.id === answer.promptId)
            ?.choices.find((choice) => choice.id === answer.choice)?.label ?? '',
      })),
    }
    try {
      return await firstValueFrom(
        this.http.post<AiWording>(`${AI_URL}/finding`, body, { timeout: FINDING_MS }),
      )
    } catch {
      return null
    }
  }

  /** False when the AI is switched off, and when that cannot be asked. */
  async isOn(): Promise<boolean> {
    try {
      return (await this.settings()).activeKey !== null
    } catch {
      return false
    }
  }

  settings(): Promise<AiSettings> {
    return firstValueFrom(this.http.get<AiSettings>(SETTINGS_URL, { timeout: SETTINGS_MS }))
  }

  async save(activeKey: string | null, model: string): Promise<void> {
    await firstValueFrom(
      this.http.put(SETTINGS_URL, { activeKey, model }, { timeout: SETTINGS_MS }),
    )
  }

  test(): Promise<AiTest> {
    return firstValueFrom(
      this.http.post<AiTest>(`${SETTINGS_URL}/test`, {}, { timeout: SETTINGS_MS }),
    )
  }
}
