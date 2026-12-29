import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { MAX_PROBLEMS, isChecked } from '@domain/dig-flow'
import { findingParts, openedFinding, wordedVisit } from '@domain/finding'
import { formatMeeting, formatMoney, hoursRange, moneyRange } from '@domain/format'
import { readinessLines, readinessOf } from '@domain/readiness'
import { SOLUTION_KEYS, needsApproval, solutionOf } from '@domain/solution'
import { Finding, Visit } from '@models/visit.model'
import { AiService } from '@services/ai.service'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { ProcessPathComponent } from '@shared/process-path/process-path.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'
import { CalculationTableComponent } from '../../report/calculation-table/calculation-table.component'
import { AiWaitComponent } from '../ai-wait/ai-wait.component'

/** The one finding, for the customer. A number that is not known is left out, never shown as 0. */
@Component({
  selector: 'app-finding',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HelpComponent,
    AiWaitComponent,
    CalculationTableComponent,
    ProcessPathComponent,
    TranslatePipe,
  ],
  templateUrl: './finding.component.html',
  styleUrls: [
    '../../../shared/card.scss',
    '../../../shared/screen.scss',
    '../../../shared/tag.scss',
    './finding.component.scss',
  ],
})
export class FindingComponent implements OnInit {
  private readonly visits = inject(VisitService)
  private readonly ai = inject(AiService)
  private readonly translation = inject(TranslationService)

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog')

  readonly solutionKeys = SOLUTION_KEYS

  visit = input.required<Visit>()

  tasks = output()
  another = output()
  edit = output()
  report = output()
  list = output()

  private readonly waiting_ = signal(false)
  readonly waiting = this.waiting_.asReadonly()
  private attempt = 0

  /** A visit checks three problems at most. */
  readonly canCheckMore = computed(() => {
    const { problems, finding } = this.visit()
    return problems.filter((problem) => isChecked(problem, finding)).length < MAX_PROBLEMS
  })

  constructor() {
    // An answer that arrives after the page was left changes nothing.
    inject(DestroyRef).onDestroy(() => this.attempt++)
  }

  /** The wording is made here after the deep check; facts that changed since are worded again. */
  ngOnInit() {
    const old = this.visit().finding
    const made = openedFinding(this.visit())
    const changed = JSON.stringify(made) !== JSON.stringify(old)
    // A finding made by stopping still has the fixed wording.
    const unworded = !!made?.partial && made.basis === undefined
    const { aiConsent } = this.visit().business
    if (made && !made.edited && aiConsent && (changed || unworded)) void this.word()
    else if (changed) this.setFinding(made)
  }

  continueWithoutWaiting() {
    this.attempt++
    this.waiting_.set(false)
    this.setFinding(openedFinding(this.visit()))
  }

  private async word() {
    const attempt = ++this.attempt
    this.waiting_.set(true)
    const wording = await this.ai.finding(this.visit())
    if (attempt !== this.attempt) return
    this.waiting_.set(false)
    if (!wording) return this.setFinding(openedFinding(this.visit()))
    this.visits.update((visit) => {
      const next = wordedVisit(visit, wording, true)
      const partial = visit.finding?.partial
      return partial && next.finding ? { ...next, finding: { ...next.finding, partial } } : next
    })
  }

  private setFinding(finding: Finding | null) {
    this.visits.update((visit) => ({ ...visit, finding }))
  }

  readonly parts = computed(() => findingParts(this.visit()))

  readonly saving = computed(() => {
    const figures = this.parts()?.figures
    const saved = figures?.saved
    if (!figures || !saved?.expected) return null
    const { money } = figures
    return {
      hours: hoursRange(saved),
      money: money && formatMoney(money.expected) !== '0' ? moneyRange(money) : null,
    }
  })

  /** The kind of solution of the marked step; `null` when it stays with people. */
  readonly solution = computed(() => {
    const problem = this.parts()?.problem
    const step = problem?.steps.find((entry) => entry.id === this.visit().finding?.stepId)
    if (!problem || !step) return null
    // The sentence about "after" may already say that a person approves.
    const said = !!this.visit().finding?.after.includes('מאשרים')
    return { kind: solutionOf(step, problem), approve: needsApproval(step) && !said }
  })

  readonly readiness = computed(() => {
    const ready = readinessOf(this.visit())
    return ready ? readinessLines(ready) : []
  })

  /** What was lost last month: money when the average sale is known, else the number of customers. */
  readonly atStake = computed(() => {
    const figures = this.parts()?.figures
    const losses = figures?.losses
    if (!figures || !losses) return null
    const one = losses === 1
    const text = this.translation
    if (figures.atStake !== null && formatMoney(figures.atStake) !== '0') {
      return {
        amount: text.t('finding.money', { n: formatMoney(figures.atStake) }),
        line: text.t(one ? 'finding.lostOne' : 'finding.lost', { n: losses }),
      }
    }
    return {
      amount: text.t(one ? 'finding.customerOne' : 'finding.customers', { n: losses }),
      line: text.t(one ? 'finding.leftOne' : 'finding.left'),
    }
  })

  readonly later = computed(() =>
    (this.parts()?.later ?? [])
      .map(({ title, checked }) =>
        checked ? title : this.translation.t('finding.unchecked', { title }),
      )
      .join(', '),
  )

  readonly meeting = computed(() => {
    const value = this.visit().finding?.nextMeeting
    return value ? formatMeeting(value) : null
  })

  setMeeting(event: Event) {
    const nextMeeting = (event.target as HTMLInputElement).value || null
    this.visits.update((visit) => ({
      ...visit,
      finding: visit.finding && { ...visit.finding, nextMeeting },
    }))
  }

  openPicker(field: HTMLInputElement) {
    try {
      field.showPicker()
    } catch {
      field.focus()
    }
  }

  openCalculation() {
    this.dialog()?.nativeElement.showModal()
  }

  closeCalculation() {
    this.dialog()?.nativeElement.close()
  }
}
