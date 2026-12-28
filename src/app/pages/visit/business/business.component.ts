import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { Business, ToolId, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { TOOL_DRAWINGS } from '@shared/process-path/process-path.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

export type NumberField = 'people' | 'averageSale' | 'hourlyCost'
export type TextField = 'name' | 'contact' | 'phone' | 'kind'

const toNumber = (text: string): number | null => {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) : null
}

@Component({
  selector: 'app-business',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DrawingComponent, TranslatePipe],
  templateUrl: './business.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/screen.scss',
    './business.component.scss',
  ],
})
export class BusinessComponent {
  private readonly visits = inject(VisitService)

  visit = input.required<Visit>()

  back = output()
  start = output()

  /** What was typed in a number field, kept so that commas do not move while typing. */
  private readonly typed_ = signal<Partial<Record<NumberField, string>>>({})

  readonly tools = Object.entries(TOOL_DRAWINGS).map(([id, drawing]) => ({
    id: id as ToolId,
    key: `tool.${id as ToolId}` as const,
    drawing,
  }))

  readonly business = computed(() => this.visit().business)
  readonly ready = computed(() => this.business().kind.trim() !== '')
  readonly numbers = computed<Record<NumberField, string>>(() => {
    const show = (field: NumberField) => {
      const stored = this.business()[field]
      const typed = this.typed_()[field]
      if (typed !== undefined && toNumber(typed) === stored) return typed
      return stored === null ? '' : stored.toLocaleString('en-US')
    }
    return {
      people: show('people'),
      averageSale: show('averageSale'),
      hourlyCost: show('hourlyCost'),
    }
  })

  setText(field: TextField, event: Event) {
    this.change({ [field]: (event.target as HTMLInputElement).value })
  }

  setNumber(field: NumberField, event: Event) {
    const element = event.target as HTMLInputElement
    const text = element.value.replace(/[^\d,]/g, '')
    element.value = text
    this.typed_.update((typed) => ({ ...typed, [field]: text }))
    this.change({ [field]: toNumber(text) })
  }

  toggleTool(id: ToolId) {
    const { tools } = this.business()
    this.change({
      tools: tools.includes(id) ? tools.filter((tool) => tool !== id) : [...tools, id],
    })
  }

  setConsent(event: Event) {
    this.change({ aiConsent: (event.target as HTMLInputElement).checked })
  }

  begin(event: Event) {
    event.preventDefault()
    if (!this.ready()) return
    if (!this.visit().prompts.length) {
      this.visits.update((visit) => ({ ...visit, prompts: HUNT_PROMPTS }))
    }
    this.start.emit()
  }

  private change(part: Partial<Business>) {
    this.visits.update((visit) => ({ ...visit, business: { ...visit.business, ...part } }))
  }
}
