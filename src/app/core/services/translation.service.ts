import { Injectable } from '@angular/core'
import { HE, TextKey, TextValues } from '@content/he'

@Injectable({ providedIn: 'root' })
export class TranslationService {
  /** The text of a key; `{name}` places take the matching value, an unknown place stays as written. */
  t(key: TextKey, values: TextValues = {}): string {
    return HE[key].replace(/\{(\w+)\}/g, (place, name: string) => String(values[name] ?? place))
  }
}
