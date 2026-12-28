/** All interface text. A missing key fails the build (`TextKey`). `{name}` places are filled by the `t` pipe. */
export const HE = {
  'app.title': 'איפה העסק מאבד זמן',
  'path.label': 'התהליך שלכם',
  'path.minutes': '{n} דקות',
  'path.waiting': '{wait} המתנה',
  'path.customerWaiting': 'והלקוח מחכה',
  'path.next': 'ומה אחר כך?',
  'path.nextStep': 'השלב הבא',
  'wait.hour': 'שעה',
  'wait.twoHours': 'שעתיים',
  'wait.hours': '{n} שעות',
  'wait.day': 'יום',
  'wait.twoDays': 'יומיים',
  'wait.days': '{n} ימים',
  'header.progress': 'שלב {n} מתוך 5',
  'header.saved': 'נשמר',
  'header.saving': 'שומר',
  'header.offline': 'נשמר בטאבלט',
  'stepper.less': 'פחות',
  'stepper.more': 'יותר',
  'confirm.yes': 'אישור',
  'confirm.no': 'ביטול',
} as const

export type TextKey = keyof typeof HE
export type TextValues = Record<string, string | number>
