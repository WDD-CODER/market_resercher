import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { HuntPrompt } from '@models/visit.model'
import { firstValueFrom } from 'rxjs'
import { environment } from '../../../environments/environment'

/** A question kept for later visits; nothing about a customer is part of it. */
export interface SavedQuestion {
  _id: string
  question: string
  title: string
  choices: HuntPrompt['choices']
  topic: string
  purpose: string
  businessKind: string
  timesUsed: number
}

const QUESTIONS_URL = `${environment.apiUrl}/api/v1/questions`
const TIME_LIMIT_MS = 25000

/** The saved questions on the server; every method fails without a connection. */
@Injectable({ providedIn: 'root' })
export class QuestionBankService {
  private readonly http = inject(HttpClient)

  list(): Promise<SavedQuestion[]> {
    return firstValueFrom(this.http.get<SavedQuestion[]>(QUESTIONS_URL, { timeout: TIME_LIMIT_MS }))
  }

  /** `offer` is read to name the kind of business, and is not stored. */
  save(prompt: HuntPrompt, offer: string): Promise<SavedQuestion> {
    return firstValueFrom(
      this.http.post<SavedQuestion>(QUESTIONS_URL, { prompt, offer }, { timeout: TIME_LIMIT_MS }),
    )
  }

  update(saved: SavedQuestion): Promise<SavedQuestion> {
    const { _id, question, title, choices, topic, purpose, businessKind } = saved
    return firstValueFrom(
      this.http.put<SavedQuestion>(
        `${QUESTIONS_URL}/${_id}`,
        { question, title, choices, topic, purpose, businessKind },
        { timeout: TIME_LIMIT_MS },
      ),
    )
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${QUESTIONS_URL}/${id}`, { timeout: TIME_LIMIT_MS }))
  }
}
