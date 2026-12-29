import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core'
import { TextKey } from '@content/he'
import { HUNT_PROMPTS } from '@content/hunt-prompts'
import { HuntAnswer, Score, Visit } from '@models/visit.model'
import { VisitService } from '@services/visit.service'
import { AnswerTilesComponent } from '@shared/answer-tiles/answer-tiles.component'
import { DrawingComponent } from '@shared/drawing/drawing.component'
import { NumberStepperComponent } from '@shared/number-stepper/number-stepper.component'
import { TranslatePipe } from '../../../core/pipes/translate.pipe'

/** The answer of a question nothing was said about yet. */
function emptyAnswer(promptId: string): HuntAnswer {
  return { promptId, isProblem: true, choice: '', note: '', timesLastMonth: 1, bother: 2 }
}

@Component({
  selector: 'app-hunt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnswerTilesComponent, DrawingComponent, NumberStepperComponent, TranslatePipe],
  templateUrl: './hunt.component.html',
  styleUrls: [
    '../../../shared/field.scss',
    '../../../shared/question.scss',
    '../../../shared/screen.scss',
    './hunt.component.scss',
  ],
})
export class HuntComponent {
  private readonly visits = inject(VisitService)

  visit = input.required<Visit>()

  back = output()
  finished = output()

  readonly moods: { score: Score; key: TextKey }[] = [
    { score: 1, key: 'hunt.bother1' },
    { score: 2, key: 'hunt.bother2' },
    { score: 3, key: 'hunt.bother3' },
  ]

  readonly index = computed(() =>
    Math.min(this.visit().cursor.prompt, this.visit().prompts.length - 1),
  )
  readonly prompt = computed(() => this.visit().prompts[this.index()])
  readonly answer = computed(
    () =>
      this.visit().hunt.find((answer) => answer.promptId === this.prompt().id) ??
      emptyAnswer(this.prompt().id),
  )

  /** Opened by the button; a question that has a note shows it anyway. */
  readonly noteOpened = linkedSignal({ source: () => this.prompt().id, computation: () => false })

  readonly found = computed(() => {
    const { prompts, hunt } = this.visit()
    return prompts.filter(
      (prompt) =>
        prompt.id !== this.prompt().id &&
        hunt.some((answer) => answer.promptId === prompt.id && answer.isProblem),
    )
  })

  /** The general version of an adapted question, offered until an answer is picked. */
  readonly general = computed(() => {
    const prompt = this.prompt()
    const general = HUNT_PROMPTS.find((entry) => entry.id === prompt.id)
    const same = JSON.stringify(general) === JSON.stringify(prompt)
    return general && !same && !this.answer().choice ? general : null
  })

  useGeneral() {
    const general = this.general()
    if (!general) return
    this.visits.update((visit) => ({
      ...visit,
      prompts: visit.prompts.map((prompt) => (prompt.id === general.id ? general : prompt)),
    }))
  }

  pick(choiceId: string | null) {
    const choice = this.prompt().choices.find((entry) => entry.id === choiceId)
    if (!choice) return
    this.save({
      choice: choice.id,
      isProblem: choice.isProblem,
      timesLastMonth: choice.isProblem ? (this.answer().timesLastMonth ?? 1) : null,
    })
  }

  setTimes(timesLastMonth: number) {
    this.save({ timesLastMonth })
  }

  setBother(bother: Score) {
    this.save({ bother })
  }

  setNote(event: Event) {
    this.save({ note: (event.target as HTMLTextAreaElement).value })
  }

  notAProblem() {
    this.save({ isProblem: false, choice: '', timesLastMonth: null, bother: 2 })
    this.next()
  }

  next() {
    if (this.index() === this.visit().prompts.length - 1) this.finished.emit()
    else this.show(this.index() + 1)
  }

  previous() {
    if (this.index() === 0) this.back.emit()
    else this.show(this.index() - 1)
  }

  private show(prompt: number) {
    this.visits.update((visit) => ({ ...visit, cursor: { ...visit.cursor, prompt } }))
  }

  private save(part: Partial<HuntAnswer>) {
    const answer = { ...this.answer(), ...part }
    this.visits.update((visit) => ({
      ...visit,
      hunt: [...visit.hunt.filter((entry) => entry.promptId !== answer.promptId), answer],
    }))
  }
}
