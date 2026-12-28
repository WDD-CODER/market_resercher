import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  untracked,
} from '@angular/core'
import { preselect } from '@domain/rank'
import { DrawingId, HuntPrompt, Problem, Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

const MOST = 3

interface Card {
  id: string
  title: string
  drawing: DrawingId
  detail: string
}

function newProblem(prompt: HuntPrompt): Problem {
  return {
    id: crypto.randomUUID(),
    promptId: prompt.id,
    title: prompt.title,
    trigger: '',
    steps: [],
    exception: '',
    exceptionsLastMonth: null,
    lossesLastMonth: null,
    casesPerMonth: null,
    ease: 2,
    info: 2,
    safety: 2,
  }
}

@Component({
  selector: 'app-choose',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DrawingComponent, TranslatePipe],
  templateUrl: './choose.component.html',
  styleUrls: ['../../../shared/screen.scss', './choose.component.scss'],
})
export class ChooseComponent {
  private readonly visits = inject(VisitService)
  private readonly translation = inject(TranslationService)

  visit = input.required<Visit>()

  back = output()
  chosen = output()

  readonly cards = computed<Card[]>(() => {
    const { prompts, hunt } = this.visit()
    return prompts.flatMap((prompt) => {
      const answer = hunt.find((entry) => entry.promptId === prompt.id && entry.isProblem)
      if (!answer) return []
      const bother = this.translation.t(`hunt.bother${answer.bother}`)
      const times = answer.timesLastMonth
      return [
        {
          id: prompt.id,
          title: prompt.title,
          drawing: prompt.choices.find((choice) => choice.id === answer.choice)?.drawing ?? 'other',
          detail:
            times === null ? bother : this.translation.t('choose.detail', { n: times, bother }),
        },
      ]
    })
  })

  /** The earlier choice, or else what comes back and bothers most. Stored when the button is pressed. */
  readonly selected = linkedSignal<string, string[]>({
    source: () => this.visit().id,
    computation: () =>
      untracked(() => {
        const open = new Set(this.cards().map((card) => card.id))
        const earlier = this.visit()
          .problems.map((problem) => problem.promptId)
          .filter((id) => open.has(id))
        return earlier.length ? earlier : preselect(this.visit().hunt)
      }),
  })

  /** A card that the answers no longer call a problem is not counted. */
  readonly picked = computed(() =>
    this.selected().filter((id) => this.cards().some((card) => card.id === id)),
  )
  readonly full = computed(() => this.picked().length >= MOST)

  toggle(id: string) {
    const picked = this.picked()
    if (picked.includes(id)) this.selected.set(picked.filter((entry) => entry !== id))
    else if (!this.full()) this.selected.set([...picked, id])
  }

  confirm() {
    const picked = this.picked()
    if (!picked.length) return
    this.visits.update((visit) => ({
      ...visit,
      cursor: { ...visit.cursor, problem: 0, step: 0, question: 'trigger' },
      problems: picked.flatMap((id) => {
        const kept = visit.problems.find((problem) => problem.promptId === id)
        const prompt = visit.prompts.find((entry) => entry.id === id)
        if (kept) return [kept]
        return prompt ? [newProblem(prompt)] : []
      }),
    }))
    this.chosen.emit()
  }
}
