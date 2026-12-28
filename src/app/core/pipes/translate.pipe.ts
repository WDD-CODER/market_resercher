import { Pipe, PipeTransform, inject } from '@angular/core'
import { TextKey, TextValues } from '@content/he'
import { TranslationService } from '@services/translation.service'

@Pipe({ name: 't' })
export class TranslatePipe implements PipeTransform {
  private readonly translation = inject(TranslationService)

  transform(key: TextKey, values?: TextValues): string {
    return this.translation.t(key, values)
  }
}
