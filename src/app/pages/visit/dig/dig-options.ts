import { TextKey } from '@content/he'
import { DrawingId, StepKind, ToolId } from '@models/visit.model'

/** A tile of a dig question before its label is translated. */
export interface DigOption<Id extends string = string> {
  id: Id
  key: TextKey
  drawing: DrawingId
}

export const KIND_OPTIONS: DigOption<StepKind>[] = [
  { id: 'retype', key: 'kind.retype', drawing: 'typing' },
  { id: 'lookup', key: 'kind.lookup', drawing: 'search' },
  { id: 'message', key: 'kind.message', drawing: 'message' },
  { id: 'chase', key: 'kind.chase', drawing: 'reminder' },
  { id: 'schedule', key: 'kind.schedule', drawing: 'week' },
  { id: 'decide', key: 'kind.decide', drawing: 'decision' },
  { id: 'human', key: 'kind.human', drawing: 'talk' },
]

export const WHO_OPTIONS: DigOption[] = [
  { id: 'me', key: 'who.me', drawing: 'me' },
  { id: 'worker', key: 'who.worker', drawing: 'worker' },
  { id: 'supplier', key: 'who.supplier', drawing: 'supplier' },
  { id: 'other', key: 'who.other', drawing: 'other' },
]

export const TOOL_OPTIONS: DigOption<ToolId>[] = [
  { id: 'whatsapp', key: 'tool.whatsapp', drawing: 'message' },
  { id: 'phone', key: 'tool.phone', drawing: 'phone' },
  { id: 'email', key: 'tool.email', drawing: 'email' },
  { id: 'paper', key: 'tool.paper', drawing: 'document' },
  { id: 'excel', key: 'tool.excel', drawing: 'typing' },
  { id: 'system', key: 'tool.system', drawing: 'search' },
]

/** The id of a wait tile is its minutes. */
export const WAIT_OPTIONS: DigOption[] = [
  { id: '0', key: 'wait.none', drawing: 'now' },
  { id: '180', key: 'wait.someHours', drawing: 'hours' },
  { id: '1440', key: 'wait.day', drawing: 'day' },
  { id: '2880', key: 'wait.twoDays', drawing: 'two-days' },
  { id: '10080', key: 'wait.weekOrMore', drawing: 'week' },
]

export const MINUTE_OPTIONS = [2, 5, 10, 20, 30, 60]
