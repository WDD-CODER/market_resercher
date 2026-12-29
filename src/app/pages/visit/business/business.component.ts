import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { Business, HuntPrompt, ToolId, Visit } from '@models/visit.model'
import { AiService } from '@services/ai.service'
import { VisitService } from '@services/visit.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { TOOL_DRAWINGS } from '@shared/process-path/process-path.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { AiWaitComponent } from '../ai-wait/ai-wait.component'

export type NumberField = 'people' | 'averageSale' | 'hourlyCost'
export type TextField = 'name' | 'contact' | 'phone' | 'kind'

const toNumber = (text: string): number | null => {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) : null
}

@Component({
  selector: 'app-business',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AiWaitComponent, DrawingComponent, TranslatePipe],
  templateUrl: './business.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/screen.scss',
    './business.component.scss',
  ],
})
export class BusinessComponent {
  private readonly visits = inject(VisitService)
  private readonly ai = inject(AiService)

  visit = input.required<Visit>()

  back = output()
  start = output()

  private readonly waiting_ = signal(false)
  readonly waiting = this.waiting_.asReadonly()
  private attempt = 0

  constructor() {
    // An answer that arrives after the page was left changes nothing.
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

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

  async begin(event: Event) {
    event.preventDefault()
    if (!this.ready()) return
    if (this.visit().prompts.length) return this.start.emit()
    if (!this.business().aiConsent) return this.startWith(HUNT_PROMPTS)

    this.waiting_.set(true)
    const attempt = ++this.attempt
    const prompts = await this.ai.prompts(this.business())
    if (attempt === this.attempt) this.startWith(prompts ?? HUNT_PROMPTS)
  }

  /** The general questions now; the answer that is still on its way is ignored. */
  startWithoutWaiting() {
    this.attempt++
    this.startWith(HUNT_PROMPTS)
  }

  private startWith(prompts: HuntPrompt[]) {
    this.visits.update((visit) => ({ ...visit, prompts }))
    this.start.emit()
  }

  private change(part: Partial<Business>) {
    this.visits.update((visit) => ({ ...visit, business: { ...visit.business, ...part } }))
  }
}
