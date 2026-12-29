import { TranslationService } from '@services/translation.service'

const DAY_MINUTES = 1440

/** The service has no dependencies, so pure functions can fill texts with it. */
export const text = new TranslationService()

/* Sums of shares are not exact in binary: 6 may arrive as 5.999999999. */
const EPSILON = 1e-9

const underHalfHour = (n: number) => n > 0 && n < 0.5 - EPSILON

/** Always rounded down: to a half under 10 hours, to a whole hour from 10. */
export function formatHours(n: number): string {
  if (underHalfHour(n)) return text.t('hours.lessThanHalf')
  const parts = n + EPSILON < 10 ? 2 : 1
  return (Math.floor((n + EPSILON) * parts) / parts).toLocaleString('en-US')
}

/** A range of hours without the unit, as a cell of the table says it. */
export function bareRange({ cautious, expected }: { cautious: number; expected: number }): string {
  if (underHalfHour(expected)) return formatHours(expected)
  if (underHalfHour(cautious)) return text.t('hours.upToBare', { to: formatHours(expected) })
  const from = formatHours(cautious)
  const to = formatHours(expected)
  return from === to ? to : text.t('report.range', { from, to })
}

export function hoursRange(
  { cautious, expected }: { cautious: number; expected: number },
  monthly = false,
): string {
  const to = formatHours(expected)
  let words: string
  if (underHalfHour(expected)) words = to
  else if (underHalfHour(cautious)) words = text.t('hours.upTo', { to })
  else if (formatHours(cautious) === to) words = text.t('wait.hours', { n: to })
  else words = text.t('finding.hoursRange', { from: formatHours(cautious), to })
  return monthly ? text.t('hours.monthly', { hours: words }) : words
}

/** Always rounded down, to 10 shekels. */
export function formatMoney(n: number): string {
  return (Math.floor(n / 10 + EPSILON) * 10).toLocaleString('en-US')
}

/** A range of money; two ends that round to the same figure are said once. */
export function moneyRange({ cautious, expected }: { cautious: number; expected: number }): string {
  const from = formatMoney(cautious)
  const to = formatMoney(expected)
  return from === to
    ? text.t('finding.money', { n: to })
    : text.t('finding.moneyRange', { from, to })
}

/** The agreed date of the next meeting, from a date and time field: the day and the hour. */
export function formatMeeting(local: string): string {
  return new Date(local).toLocaleString('he-IL', {
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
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
