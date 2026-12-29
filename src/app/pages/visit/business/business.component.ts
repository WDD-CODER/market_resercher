import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core'
import { Business, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

export type NumberField = 'people' | 'averageSale' | 'hourlyCost'
export type TextField = 'name' | 'contact' | 'phone'

const toNumber = (text: string): number | null => {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) : null
}

/** The business's details, and before the first question: who keeps the answers. */
@Component({
  selector: 'app-business',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, TranslatePipe],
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

  readonly business = computed(() => this.visit().business)
  readonly privacy = computed(() => this.visit().cursor.question === 'privacy')
  private readonly chosen_ = signal<boolean | null>(null)
  /**
   * With or without AI; nothing is chosen for the owner, and an earlier yes is kept. A visit that
   * already has its questions was answered before, so its no is kept too.
   */
  readonly choice = computed(() => {
    const { aiConsent } = this.business()
    return this.chosen_() ?? (aiConsent || (this.visit().prompts.length ? false : null))
  })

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

  /** Every visit passes the privacy screen, so that the choice about the AI can be changed. */
  next(event: Event) {
    event.preventDefault()
    this.show('privacy')
  }

  choose(aiConsent: boolean) {
    this.chosen_.set(aiConsent)
    this.change({ aiConsent })
  }

  leavePrivacy() {
    this.show('')
  }

  begin() {
    if (this.choice() === null) return
    // A visit that already has its questions is past the first subject.
    this.show(this.visit().prompts.length ? '' : '0')
    this.start.emit()
  }

  private show(question: string) {
    this.visits.update((visit) => ({ ...visit, cursor: { ...visit.cursor, question } }))
  }

  private change(part: Partial<Business>) {
    this.visits.update((visit) => ({ ...visit, business: { ...visit.business, ...part } }))
  }
}
