import { TranslationService } from '@services/translation.service'

const DAY_MINUTES = 1440

/** The service has no dependencies, so pure functions can fill texts with it. */
export const text = new TranslationService()

export function formatHours(n: number): string {
  return (Math.round(n * 2) / 2).toLocaleString('en-US')
}

export function formatMoney(n: number): string {
  return (Math.round(n / 50) * 50).toLocaleString('en-US')
}

export function formatWait(minutes: number): string {
  if (minutes >= DAY_MINUTES) {
    const days = Math.round(minutes / DAY_MINUTES)
    if (days === 1) return text.t('wait.day')
    return days === 2 ? text.t('wait.twoDays') : text.t('wait.days', { n: days })
  }
  const hours = Math.max(1, Math.round(minutes / 60))
  if (hours === 1) return text.t('wait.hour')
  return hours === 2 ? text.t('wait.twoHours') : text.t('wait.hours', { n: hours })
}
