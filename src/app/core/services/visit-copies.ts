import { Visit } from '@models/visit.model'

/**
 * The tablet's copy of a visit, kept in `localStorage` under `visit:<id>`.
 * `sending` is a request whose reply has not arrived; it is repeated unchanged until it is answered.
 */
export interface VisitCopy {
  visit: Visit
  baseRevision: number
  mutationId: string
  sent: boolean
  sending?: { visit: Visit; mutationId: string }
}

const PREFIX = 'visit:'

export function readCopy(id: string): VisitCopy | null {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + id) ?? 'null')
  } catch {
    return null
  }
}

export function writeCopy(id: string, copy: VisitCopy): void {
  localStorage.setItem(PREFIX + id, JSON.stringify(copy))
}

export function removeCopy(id: string): void {
  localStorage.removeItem(PREFIX + id)
}

export function copyIds(): string[] {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .map((key) => key.slice(PREFIX.length))
}

export function hasUnsentCopy(): boolean {
  return copyIds().some((id) => readCopy(id)?.sent === false)
}
