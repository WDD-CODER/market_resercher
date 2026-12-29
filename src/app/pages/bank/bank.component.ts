import { HttpErrorResponse } from '@angular/common/http'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core'
import { Router } from '@angular/router'
import { TextKey } from '@content/he'
import { QuestionBankService, SavedQuestion } from '@services/question-bank.service'
import { ConfirmDialogComponent } from '@shared/confirm-dialog/confirm-dialog.component'
import { HelpComponent } from '@shared/help/help.component'
import { TranslatePipe } from '../../core/pipes/translate.pipe'

export type EditField = 'question' | 'topic' | 'businessKind' | 'purpose'

/** The page of saved questions: search, edit and delete. */
@Component({
  selector: 'app-bank',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HelpComponent, ConfirmDialogComponent, TranslatePipe],
  templateUrl: './bank.component.html',
  styleUrls: [
    '../../shared/field.scss',
    '../../shared/screen.scss',
    '../../shared/error.scss',
    './bank.component.scss',
  ],
})
export class BankComponent {
  private readonly bank = inject(QuestionBankService)
  private readonly router = inject(Router)

  private readonly confirm = viewChild.required(ConfirmDialogComponent)

  private readonly list_ = signal<SavedQuestion[]>([])
  private readonly state_ = signal<'loading' | 'error' | 'ready'>('loading')
  private readonly notice_ = signal<TextKey | null>(null)
  private readonly editing_ = signal<SavedQuestion | null>(null)
  private readonly search_ = signal('')
  private readonly kind_ = signal('')
  readonly state = this.state_.asReadonly()
  readonly notice = this.notice_.asReadonly()
  /** The question being edited, with what was typed so far. */
  readonly editing = this.editing_.asReadonly()
  readonly total = computed(() => this.list_().length)

  readonly shown = computed(() => {
    const search = this.search_().trim().toLowerCase()
    const kind = this.kind_().trim().toLowerCase()
    return this.list_().filter(
      (entry) =>
        [entry.question, entry.title, entry.topic, entry.purpose]
          .join(' ')
          .toLowerCase()
          .includes(search) && entry.businessKind.toLowerCase().includes(kind),
    )
  })

  constructor() {
    void this.load()
  }

  async load() {
    this.state_.set('loading')
    try {
      this.list_.set(await this.bank.list())
      this.state_.set('ready')
    } catch {
      this.state_.set('error')
    }
  }

  back() {
    void this.router.navigateByUrl('/')
  }

  setSearch(event: Event) {
    this.search_.set((event.target as HTMLInputElement).value)
  }

  setKind(event: Event) {
    this.kind_.set((event.target as HTMLInputElement).value)
  }

  edit(entry: SavedQuestion) {
    this.notice_.set(null)
    this.editing_.set(entry)
  }

  cancel() {
    this.notice_.set(null)
    this.editing_.set(null)
  }

  type(field: EditField, event: Event) {
    const value = (event.target as HTMLInputElement).value
    this.editing_.update((entry) => entry && { ...entry, [field]: value })
  }

  typeAnswer(index: number, event: Event) {
    const label = (event.target as HTMLInputElement).value
    this.editing_.update(
      (entry) =>
        entry && {
          ...entry,
          choices: entry.choices.map((choice, at) =>
            at === index ? { ...choice, label } : choice,
          ),
        },
    )
  }

  async save(event: Event) {
    event.preventDefault()
    const entry = this.editing_()
    if (!entry) return
    this.notice_.set(null)
    try {
      const saved = await this.bank.update(entry)
      this.list_.update((list) => list.map((old) => (old._id === saved._id ? saved : old)))
      this.editing_.set(null)
    } catch (error) {
      const duplicate = (error as HttpErrorResponse).status === 409
      this.notice_.set(duplicate ? 'bank.duplicate' : 'bank.saveFailed')
    }
  }

  async remove(entry: SavedQuestion) {
    if (!(await this.confirm().ask('bank.confirmDelete'))) return
    this.notice_.set(null)
    try {
      await this.bank.remove(entry._id)
      this.list_.update((list) => list.filter((old) => old._id !== entry._id))
    } catch {
      this.notice_.set('bank.deleteFailed')
    }
  }
}
