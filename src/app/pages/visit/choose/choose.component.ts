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
import { MAX_PROBLEMS, isChecked } from '@domain/dig-flow'
import { preselect } from '@domain/rank'
import { DrawingId, HuntPrompt, Problem, Visit } from '@models/visit.model'
import { TranslationService } from '@services/translation.service'
import { VisitService } from '@services/visit.service'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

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
    told: '',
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
  imports: [HelpComponent, DrawingComponent, TranslatePipe],
  templateUrl: './choose.component.html',
  styleUrls: ['../../../shared/screen.scss', './choose.component.scss'],
})
export class ChooseComponent {
  private readonly visits = inject(VisitService)
  private readonly translation = inject(TranslationService)

  visit = input.required<Visit>()

  back = output()
  chosen = output()

  private readonly checked = computed(() => {
    const { problems, finding } = this.visit()
    return problems.filter((problem) => isChecked(problem, finding))
  })
  readonly anyChecked = computed(() => this.checked().length > 0)

  readonly cards = computed<Card[]>(() => {
    const { prompts, hunt } = this.visit()
    const done = new Set(this.checked().map((problem) => problem.promptId))
    if (this.checked().length >= MAX_PROBLEMS) return []
    return prompts.flatMap((prompt) => {
      if (done.has(prompt.id)) return []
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

  /** An unfinished choice, or else what comes back and bothers most. Stored when the button is pressed. */
  readonly selected = linkedSignal<string, string>({
    source: () => this.visit().id,
    computation: () =>
      untracked(() => {
        const open = new Set(this.cards().map((card) => card.id))
        const { problems, hunt } = this.visit()
        const earlier = problems.find((problem) => open.has(problem.promptId))
        return earlier?.promptId ?? preselect(hunt.filter((entry) => open.has(entry.promptId)))[0]
      }),
  })

  /** A card that the answers no longer call a problem is not counted. */
  readonly picked = computed(() =>
    this.cards().some((card) => card.id === this.selected()) ? this.selected() : '',
  )

  pick(id: string) {
    this.selected.set(id)
  }

  confirm() {
    const id = this.picked()
    const prompt = this.visit().prompts.find((entry) => entry.id === id)
    if (!prompt) return
    this.visits.update((visit) => {
      const kept = visit.problems.find((problem) => problem.promptId === id)
      const chosen = kept ?? newProblem(prompt)
      const checked = this.checked()
      // What was told about another problem stays, while there is room for it.
      const room = MAX_PROBLEMS - 1 - checked.length
      const others = visit.problems
        .filter((problem) => problem !== kept && !checked.includes(problem))
        .filter((problem) => problem.steps.length || problem.told)
        .slice(0, room)
      const problems = [...checked, ...others, chosen]
      const cursor = { ...visit.cursor, problem: problems.length - 1, step: 0, question: 'tell' }
      return { ...visit, cursor, problems }
    })
    this.chosen.emit()
  }
}
