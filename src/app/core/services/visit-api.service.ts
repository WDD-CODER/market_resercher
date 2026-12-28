import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { Stage, Visit } from '@models/visit.model'
import { firstValueFrom } from 'rxjs'
import { environment } from '../../../environments/environment'

export interface VisitSummary {
  id: string
  businessName: string
  businessKind: string
  stage: Stage
  updatedAt: string
}

export interface SavedVisit {
  revision: number
  updatedAt: string
}

const URL = `${environment.apiUrl}/api/v1/visits`
const OPTIONS = { timeout: 15000 }

/** The visit routes of the server. Failures are `HttpErrorResponse`s. */
@Injectable({ providedIn: 'root' })
export class VisitApiService {
  private readonly http = inject(HttpClient)

  save(visit: Visit, baseRevision: number, mutationId: string): Promise<SavedVisit> {
    const body = { visit, baseRevision, mutationId }
    return firstValueFrom(this.http.put<SavedVisit>(`${URL}/${visit.id}`, body, OPTIONS))
  }

  get(id: string): Promise<Visit> {
    return firstValueFrom(this.http.get<Visit>(`${URL}/${id}`, OPTIONS))
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${URL}/${id}`, OPTIONS))
  }

  list(): Promise<VisitSummary[]> {
    return firstValueFrom(this.http.get<VisitSummary[]>(URL, OPTIONS))
  }
}
