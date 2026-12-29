import { HttpClient, HttpErrorResponse } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { describeBusiness, factText, ownWords, profileOf } from '@domain/profile'
import { rankTold } from '@domain/finding'
import { strongestAnswer } from '@domain/early-finding'
import { probeAnswer } from '@domain/probes'
import { StepDraft } from '@domain/told'
import {
  EarlyFinding,
  FactId,
  Gap,
  HuntPrompt,
  Probe,
  Problem,
  Score,
  Visit,
} from '@models/visit.model'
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
const QUESTIONS_MS = 100000
const MORE_MS = 55000
const FINDING_MS = 25000
const STEPS_MS = 25000
const PROBES_MS = 55000
const SETTINGS_MS = 20000

/** The six cards as the owner saw and confirmed them. */
function summaryOf(visit: Visit) {
  const { facts, gaps } = profileOf(visit)
  return facts.map((fact) => ({ id: fact.id, answer: factText(fact, gaps), unknown: fact.unknown }))
}

/** The AI routes of the server. Without consent nothing is sent; `null` means: use the fixed wording. */
@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly http = inject(HttpClient)
  private made: { key: string; prompts: Promise<HuntPrompt[] | null> } | null = null
  private probed: { key: string; probes: Promise<Probe[] | null> } | null = null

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

  /**
   * The ten questions written for this business. The same summary is asked about once: a second call gets the
   * answer of the first, ready or on its way.
   */
  questions(visit: Visit): Promise<HuntPrompt[] | null> {
    const { aiConsent, people } = visit.business
    const facts = summaryOf(visit)
    if (!aiConsent || !facts.some((fact) => fact.answer.trim())) return Promise.resolve(null)
    const key = JSON.stringify([visit.id, people, facts])
    if (this.made?.key !== key) {
      this.made = { key, prompts: this.ask(key, { facts, people }) }
    }
    return this.made.prompts
  }

  /** Up to two more questions about what the answers left unclear. */
  async more(visit: Visit): Promise<HuntPrompt[] | null> {
    if (!visit.business.aiConsent) return null
    const { prompts, hunt } = visit
    try {
      const reply = await firstValueFrom(
        this.http.post<{ prompts: HuntPrompt[] }>(
          `${AI_URL}/more`,
          { facts: summaryOf(visit), prompts, hunt },
          { timeout: MORE_MS },
        ),
      )
      return reply.prompts
    } catch {
      return null
    }
  }

  private async ask(key: string, body: object): Promise<HuntPrompt[] | null> {
    try {
      const reply = await firstValueFrom(
        this.http.post<{ prompts: HuntPrompt[] }>(`${AI_URL}/questions`, body, {
          timeout: QUESTIONS_MS,
        }),
      )
      return reply.prompts
    } catch (error) {
      // A request that never reached the server is made again next time.
      if ((error as HttpErrorResponse).status === 0 && this.made?.key === key) this.made = null
      return null
    }
  }

  /** The told case as steps. */
  async steps(visit: Visit, told: string): Promise<StepDraft[] | null> {
    if (!visit.business.aiConsent) return null
    try {
      const reply = await firstValueFrom(
        this.http.post<{ steps: StepDraft[] }>(`${AI_URL}/steps`, { told }, { timeout: STEPS_MS }),
      )
      return reply.steps
    } catch {
      return null
    }
  }

  /** The two questions about one problem. The same steps are asked about once. */
  probes(visit: Visit, problem: Problem): Promise<Probe[] | null> {
    if (!visit.business.aiConsent) return Promise.resolve(null)
    const steps = problem.steps.map(({ text, who, tool, kind, activeMinutes, waitMinutes }) => ({
      text,
      who,
      tool,
      kind,
      activeMinutes,
      waitMinutes,
    }))
    const sent = { title: problem.title, told: problem.told ?? problem.trigger, steps }
    const key = JSON.stringify([visit.id, problem.id, sent])
    if (this.probed?.key !== key) {
      const body = { facts: summaryOf(visit), problem: sent }
      this.probed = { key, probes: this.askProbes(key, body) }
    }
    return this.probed.probes
  }

  private async askProbes(key: string, body: object): Promise<Probe[] | null> {
    try {
      const reply = await firstValueFrom(
        this.http.post<{ probes: Probe[] }>(`${AI_URL}/probe`, body, { timeout: PROBES_MS }),
      )
      return reply.probes
    } catch {
      // A failed call is made again the next time it is asked for.
      if (this.probed?.key === key) this.probed = null
      return null
    }
  }

  /** The preliminary finding about the problem that was found. */
  async earlyFinding(
    visit: Visit,
  ): Promise<Pick<EarlyFinding, 'headline' | 'told' | 'solution' | 'unknown'> | null> {
    const found = strongestAnswer(visit)
    if (!visit.business.aiConsent || !found) return null
    const { note, timesLastMonth, bother } = found.answer
    const answer = { title: found.prompt.title, choice: found.label, note, timesLastMonth, bother }
    const body = { preliminary: true, kind: describeBusiness(visit), answer }
    try {
      return await firstValueFrom(
        this.http.post<EarlyFinding>(`${AI_URL}/finding`, body, { timeout: FINDING_MS }),
      )
    } catch {
      return null
    }
  }

  /** The finding about the problem that ranks first. */
  async finding(visit: Visit): Promise<AiWording | null> {
    if (!visit.business.aiConsent) return null
    const body = {
      kind: describeBusiness(visit),
      // The answers of the two questions go as their words.
      problems: rankTold(visit).map(({ problem }) => ({
        ...problem,
        probes: problem.probes?.map((probe) => ({
          question: probe.question,
          answer: probeAnswer(probe),
        })),
      })),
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
