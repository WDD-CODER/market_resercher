import { HuntPrompt } from '@models/visit.model'

/** The general questions, in the order and wording of `e-questions.html`. `title` is the short problem name on cards. */
export const HUNT_PROMPTS: HuntPrompt[] = [
  {
    id: 'slow-reply',
    title: 'לקוחות שמחכים לתשובה',
    question: 'חשבו על הלקוח החדש האחרון שפנה. כמה זמן עבר עד שענו לו?',
    choices: [
      { id: 'minutes', label: 'כמה דקות', drawing: 'now', isProblem: false },
      { id: 'hours', label: 'כמה שעות', drawing: 'hours', isProblem: true },
      { id: 'day', label: 'יום', drawing: 'day', isProblem: true },
      { id: 'longer', label: 'יומיים או יותר', drawing: 'week', isProblem: true },
      { id: 'never', label: 'לא ענינו', drawing: 'no', isProblem: true },
    ],
  },
  {
    id: 'lost-quote',
    title: 'הצעות מחיר שנתקעות',
    question: 'הצעת המחיר האחרונה שלא קיבלתם עליה תשובה: מישהו חזר ללקוח?',
    choices: [
      { id: 'same-week', label: 'כן, באותו שבוע', drawing: 'yes', isProblem: false },
      { id: 'late', label: 'כן, אבל מאוחר', drawing: 'hours', isProblem: true },
      { id: 'no', label: 'לא חזרנו', drawing: 'no', isProblem: true },
      { id: 'unsure', label: 'לא זוכרים', drawing: 'other', isProblem: true },
    ],
  },
  {
    id: 'repeat-question',
    title: 'שאלות שחוזרות',
    question: 'מה לקוחות שאלו השבוע שכבר עניתם עליו מאה פעם?',
    choices: [
      { id: 'price', label: 'מחיר', drawing: 'money', isProblem: true },
      { id: 'hours-place', label: 'שעות ומיקום', drawing: 'place', isProblem: true },
      { id: 'availability', label: 'זמינות', drawing: 'week', isProblem: true },
      { id: 'how', label: 'איך זה עובד', drawing: 'talk', isProblem: true },
      { id: 'order-status', label: 'מצב ההזמנה', drawing: 'goods', isProblem: true },
    ],
  },
  {
    id: 'double-typing',
    title: 'הקלדה כפולה',
    question: 'מה רשמתם במקום אחד ואז הקלדתם שוב במקום אחר?',
    choices: [
      { id: 'customer', label: 'פרטי לקוח', drawing: 'customer', isProblem: true },
      { id: 'order', label: 'הזמנה', drawing: 'goods', isProblem: true },
      { id: 'quote', label: 'הצעת מחיר', drawing: 'document', isProblem: true },
      { id: 'invoice', label: 'חשבונית', drawing: 'money', isProblem: true },
      { id: 'work-hours', label: 'שעות עבודה', drawing: 'hours', isProblem: true },
    ],
  },
  {
    id: 'waiting',
    title: 'דברים שנתקעים',
    question: 'מה תקוע אצלכם עכשיו, ולמי זה מחכה?',
    choices: [
      { id: 'supplier', label: 'לספק', drawing: 'supplier', isProblem: true },
      { id: 'customer', label: 'ללקוח', drawing: 'customer', isProblem: true },
      { id: 'me', label: 'לי', drawing: 'me', isProblem: true },
      { id: 'worker', label: 'לעובד', drawing: 'worker', isProblem: true },
      { id: 'accountant', label: 'לרואה החשבון', drawing: 'accountant', isProblem: true },
    ],
  },
  {
    id: 'in-your-head',
    title: 'הכול בראש שלכם',
    question: 'אם תיעלמו לשבוע, על מה יתקשרו אליכם?',
    choices: [
      { id: 'prices', label: 'מחירים', drawing: 'money', isProblem: true },
      { id: 'customers', label: 'לקוחות מסוימים', drawing: 'customer', isProblem: true },
      { id: 'orders', label: 'הזמנות', drawing: 'goods', isProblem: true },
      { id: 'faults', label: 'תקלות', drawing: 'repair', isProblem: true },
      { id: 'passwords', label: 'סיסמאות וקבצים', drawing: 'document', isProblem: true },
    ],
  },
  {
    id: 'rework',
    title: 'עבודה שחוזרת',
    question: 'מה חזר אליכם בחודש האחרון אחרי שחשבתם שסיימתם?',
    choices: [
      { id: 'wrong-details', label: 'טעות בפרטים', drawing: 'typing', isProblem: true },
      { id: 'unhappy', label: 'לקוח לא מרוצה', drawing: 'customer', isProblem: true },
      { id: 'missing', label: 'חסר מידע', drawing: 'search', isProblem: true },
      { id: 'fix', label: 'תיקון', drawing: 'repair', isProblem: true },
      { id: 'invoice', label: 'חשבונית', drawing: 'document', isProblem: true },
    ],
  },
  {
    id: 'unpaid',
    title: 'תשלומים שלא נגבו',
    question: 'איזה לקוח עוד חייב לכם כסף, ומי מזכיר לו?',
    choices: [
      { id: 'me', label: 'אני מזכיר', drawing: 'me', isProblem: true },
      { id: 'staff', label: 'מישהו בעסק', drawing: 'worker', isProblem: true },
      { id: 'nobody', label: 'אף אחד', drawing: 'no', isProblem: true },
      { id: 'no-debts', label: 'אין חובות', drawing: 'yes', isProblem: false },
    ],
  },
  {
    id: 'no-show',
    title: 'לקוחות שלא מגיעים',
    question: 'מתי מישהו ביטל ברגע האחרון או לא הגיע? מה זה עלה לכם?',
    choices: [
      { id: 'empty-hour', label: 'שעה ריקה', drawing: 'hours', isProblem: true },
      { id: 'drive', label: 'נסיעה לחינם', drawing: 'supplier', isProblem: true },
      { id: 'waste', label: 'סחורה שנזרקה', drawing: 'goods', isProblem: true },
      { id: 'nothing', label: 'לא עלה כלום', drawing: 'yes', isProblem: false },
    ],
  },
  {
    id: 'evening',
    title: 'עבודה בערב',
    question: 'מה הדבר האחרון שעשיתם בשביל העסק אחרי שסגרתם?',
    choices: [
      { id: 'messages', label: 'הודעות', drawing: 'message', isProblem: true },
      { id: 'quotes', label: 'הצעות מחיר', drawing: 'document', isProblem: true },
      { id: 'invoices', label: 'חשבוניות', drawing: 'money', isProblem: true },
      { id: 'schedule', label: 'סידור עבודה', drawing: 'week', isProblem: true },
      { id: 'orders', label: 'הזמנות', drawing: 'goods', isProblem: true },
    ],
  },
]
