/*
 * Invented owners for measuring the interview. `practice` owners may be read while the wording is improved;
 * `exam` owners were written before the first measured change, and their conversations are not read until the end, so
 * that a better score there cannot come from fitting the wording to them.
 *
 * truth: what is really going on. The owner says a fact only when a question really asks for it.
 * believes: what the owner thinks the problem is. root: the cause they have not noticed.
 * monthly: what the root costs a month in shekels, a fair range worked out from the facts.
 * facts: what a good conversation brings out. tasks: recurring work, with the kinds of help that fit it:
 *   automate (runs by itself), prepare (a text or an assistant prepares, a person approves), change (a new habit or
 *   rule, no tool needed), person (must stay by hand).
 */
export const OWNERS = [
  {
    id: 'dogs', set: 'practice', area: 'עמק חפר',
    telling: 'אילוף כלבים, בנוסף פנסיון עד 10 כלבים בממוצע 4 בשבוע, וקורס אילוף ללקוחות פרטיים. מגיעים מפייסבוק ומפה לאוזן וקצת גוגל. יש לי עובדים שמטפלים בפנסיון ומעבירים אילופים, אני עושה את העסקים והקורסים',
    believes: 'unreliable workers',
    root: 'Dog and client information lives only in the owner\'s phone, so workers cannot run a day without the owner; calls and no-shows pull the owner out of paid courses.',
    monthly: [3000, 7000],
    facts: [
      'Three part-time workers; twice a month one does not show up and the owner drops a course evening worth 1,800 ILS to cover',
      'Feeding and medicine notes are only in the owner\'s WhatsApp',
      'Workers call about 5 times a day, also in the middle of a course',
      'The owner re-types client details from WhatsApp to Excel about 10 times a month, 10 minutes each',
      'Every boarding client asks what to bring',
      'Boarding is about 40% full except in holidays, when 6 to 8 dogs are turned away and no list is kept',
      'Clients who finish training are never offered boarding'
    ],
    tasks: [
      { task: 'giving workers each dog\'s feeding and medicine details', fits: ['prepare', 'automate', 'change'] },
      { task: 'copying client details from WhatsApp to Excel', fits: ['automate', 'prepare'] },
      { task: 'answering clients what to bring to the boarding', fits: ['automate', 'prepare'] },
      { task: 'offering boarding to clients who finished training, and to those turned away', fits: ['prepare', 'automate'] },
      { task: 'training the dogs and judging a dog\'s behaviour', fits: ['person'] }
    ]
  },
  {
    id: 'garage', set: 'practice', area: 'חיפה והקריות',
    telling: 'מוסך קטן, אני ועוד שני מכונאים ואשתי במשרד. טיפולים שוטפים ותיקונים, הרבה לקוחות קבועים, גם שתי חברות עם רכבים. מביאים את האוטו בבוקר ורוצים אותו בצהריים',
    believes: 'another mechanic is missing',
    root: 'Waiting for the client\'s phone approval of extra work blocks lifts and parts orders; mechanics are not missing.',
    monthly: [6000, 25000],
    facts: [
      '4 lifts and about 9 cars a day; extra work is found on about 4 cars a day',
      'Clients do not answer the approval call for 1 to 3 hours and the car waits on the lift',
      'About 2 cars a day finish only the next day',
      'Parts are ordered only after the approval and the second delivery comes at 14:00',
      'Twice a month a client argues about work without written approval, a discount of about 400 ILS each time',
      'The office answers about 20 "is it ready" calls a day',
      'Fleet clients pay 60 days late, about 38,000 ILS open'
    ],
    tasks: [
      { task: 'getting the client\'s approval for extra work', fits: ['prepare', 'automate', 'change'] },
      { task: 'answering "is the car ready" calls', fits: ['automate', 'prepare'] },
      { task: 'chasing fleet payments', fits: ['automate', 'prepare'] },
      { task: 'ordering parts', fits: ['change', 'prepare', 'person'] },
      { task: 'diagnosing the car and explaining a large or safety repair', fits: ['person'] }
    ]
  },
  {
    id: 'carpenter', set: 'practice', area: 'השפלה',
    telling: 'נגרות, מטבחים וארונות בהזמנה. אני, נגר אחד ומתקין. מגיעים מהמלצות ומאדריכלית אחת שעובדת איתי. מודדים, הצעה, ייצור, התקנה. תמיד באיחור',
    believes: 'the carpenter is slow and a CNC machine for 180,000 ILS would help',
    root: 'Small low-paid jobs, priced without counting hours, eat the shop days of the kitchens and delay them and their last payment.',
    monthly: [10000, 35000],
    facts: [
      '2 to 3 kitchens a month at about 32,000 ILS',
      'About 6 small jobs a month at about 900 ILS',
      'Small jobs take about 40% of the shop\'s days, each needs its own measuring, setup and installation trip',
      'Hours were never counted against price',
      'Kitchens slip 2 to 3 weeks',
      'The last 30% of a kitchen, about 9,600 ILS, is paid only after the late installation and a second visit for 4 to 5 open items',
      'The architect brings half the kitchens and complained about delays'
    ],
    tasks: [
      { task: 'deciding on, pricing and grouping small jobs', fits: ['change', 'prepare'] },
      { task: 'writing quotes', fits: ['prepare'] },
      { task: 'collecting the last payment and closing the list of open items', fits: ['prepare', 'automate', 'change'] },
      { task: 'updating the client and the architect about dates', fits: ['prepare', 'automate'] },
      { task: 'measuring and the design decisions with the client', fits: ['person'] }
    ]
  },
  {
    id: 'florist', set: 'practice', area: 'ירושלים',
    telling: 'חנות פרחים ועיצוב אירועים קטנים. אני ועובדת אחת, ושליח לפי צורך. יום שישי מטורף, אמצע השבוע ריק. יש גם כמה בתי מלון קטנים שלוקחים כל שבוע',
    believes: 'a second worker is needed on Fridays',
    root: 'Demand that could be known ahead (dates, regular buyers, Friday pre-orders) is never written down, so flowers are bought by feeling, a quarter is thrown away and everything lands on Friday.',
    monthly: [4400, 9000],
    facts: [
      'Flowers are bought on Wednesday by feeling',
      'About a quarter is thrown away by Sunday, around 1,100 ILS a week',
      'About 60 walk-ins in 5 hours on Friday, a queue to the street and people who leave',
      'No list of who bought for which birthday or anniversary, though the same people come every year',
      '3 hotels pay 350 ILS a week each since 2021 while flower prices rose by a third',
      'One hotel takes 2 hours of arranging a week',
      'Event quotes go back and forth with pictures for days and 1 of 4 closes'
    ],
    tasks: [
      { task: 'taking Friday orders ahead', fits: ['automate', 'prepare', 'change'] },
      { task: 'deciding how much to buy', fits: ['change', 'prepare'] },
      { task: 'reminding regular buyers of their dates', fits: ['automate', 'prepare'] },
      { task: 'event quotes with pictures and versions', fits: ['prepare', 'change'] },
      { task: 'updating hotel prices', fits: ['prepare', 'change'] },
      { task: 'arranging and choosing colours', fits: ['person'] }
    ]
  },
  {
    id: 'tutor', set: 'practice', area: 'מודיעין',
    telling: 'מרכז למידה קטן, מתמטיקה ואנגלית, אני ועוד ארבעה מורים. בעיקר תיכון. הורים מתקשרים בדרך כלל אחרי ציון רע. עובדים אחר הצהריים',
    believes: 'more advertising is needed',
    root: 'Parents see no progress between lessons and grades, so they leave after one bad grade, and advertising refills a leaking bucket.',
    monthly: [6000, 14000],
    facts: [
      'About 70 students at 160 ILS a lesson',
      'About 7 students a month leave, after about 9 lessons',
      'Parents hear nothing between the first lesson and the next grade, though the teachers know who is improving',
      'About 9 new students a month, half from Google ads that cost 3,000 ILS a month',
      '14:00 to 16:00 is empty, 17:00 to 19:00 is full and about 5 requests a month are refused',
      'About 25 messages a day about changing lessons, to the owner\'s private phone in the evening',
      'Teachers write hours on paper and wages take about 6 hours a month'
    ],
    tasks: [
      { task: 'telling parents how the student is doing', fits: ['prepare'] },
      { task: 'changing lesson times', fits: ['automate', 'prepare', 'change'] },
      { task: 'collecting teachers\' hours for wages', fits: ['automate', 'prepare'] },
      { task: 'offering the empty early hours to those who were refused', fits: ['prepare', 'change', 'automate'] },
      { task: 'teaching and a hard talk with a parent', fits: ['person'] }
    ]
  },
  {
    id: 'aircon', set: 'practice', area: 'גליל עליון',
    telling: 'מתקינים ומתקנים מזגנים לבתים ולעסקים קטנים, אני ושני עובדים. מתקשרים אליי, אני הולך לראות ונותן מחיר. בקיץ לא נושמים, בחורף שקט',
    believes: 'another worker is needed for the summer',
    root: 'Nothing is asked or photographed before driving, so summer road hours are burned on quotes that do not close and on second trips; and yearly service for 600 past customers is ignored while winter is empty.',
    monthly: [5000, 15000],
    facts: [
      'About 14 calls a day in summer and 2 in winter',
      'About 5 visits a week only to give a price, 1.5 hours each, and about half do not buy',
      'Many of these could be priced from photos',
      'A third of repairs need a second trip because the part was not in the van; the model is not asked on the phone',
      'Past customers are never called for yearly cleaning, though there are about 600 old invoices',
      'Quotes go out about 2 days later, from a notebook'
    ],
    tasks: [
      { task: 'collecting photos, model and address before driving', fits: ['automate', 'prepare', 'change'] },
      { task: 'writing and sending the quote', fits: ['prepare'] },
      { task: 'reminding past customers of a yearly service', fits: ['automate', 'prepare'] },
      { task: 'preparing the van with parts', fits: ['change', 'prepare'] },
      { task: 'judging a difficult installation on site', fits: ['person'] }
    ]
  },
  {
    id: 'bookkeeper', set: 'exam', area: 'פתח תקווה',
    telling: 'משרד הנהלת חשבונות, אני ושתי עובדות. עצמאים וחברות קטנות, רובם איתנו שנים. סוף חודש זה סיוט, ובאמצע החודש יותר רגוע. לקוחות מגיעים מהמלצות',
    believes: 'a third bookkeeper is needed',
    root: 'Clients send papers late and in pieces with no fixed list or date, so the team chases and re-opens the same file several times and all the work lands on five days; fixed old prices hide how much some clients cost.',
    monthly: [7000, 16000],
    facts: [
      'About 85 clients at an average of 650 ILS a month',
      'About 50 of them send documents after the 10th, on WhatsApp, by mail and in bags',
      'Each late file is opened about 3 times, around 20 minutes extra each time',
      'The two workers spend about 2 hours a day in the first half of the month on reminders by phone and WhatsApp',
      'About 12 clients take three times the work of the others at the same price',
      'Prices were last raised in 2022',
      'Clients ask again and again for the same papers: income confirmation, tax certificate, about 30 a month',
      'Two fines for late filing this year, about 1,200 ILS, were paid by the office'
    ],
    tasks: [
      { task: 'reminding clients to send documents', fits: ['automate', 'prepare'] },
      { task: 'checking which documents are missing', fits: ['automate', 'prepare'] },
      { task: 'sending standard confirmations and certificates', fits: ['automate', 'prepare'] },
      { task: 'updating prices for clients who take more work', fits: ['prepare', 'change'] },
      { task: 'typing invoices into the system', fits: ['automate', 'prepare'] },
      { task: 'judging a tax question and advising a client', fits: ['person'] }
    ]
  },
  {
    id: 'photographer', set: 'exam', area: 'רחובות',
    telling: 'צלמת משפחות, ניובורן ובר מצוות. עובדת לבד, סטודיו קטן בבית ובחוץ. רוב הלקוחות מאינסטגרם והמלצות. אחרי הצילום אני עורכת ושולחת גלריה לבחירה',
    believes: 'more followers and a better camera are needed',
    root: 'After the shoot clients get an open gallery with no date and no guidance, so choosing drags for weeks, albums and prints are not ordered and the final payment waits; she keeps looking for new clients instead.',
    monthly: [3500, 9000],
    facts: [
      'About 11 shoots a month at about 1,100 ILS',
      'Clients take 3 to 6 weeks to choose pictures and she reminds them 3 or 4 times',
      'About 9 galleries are open at any time; half of the price, about 550 ILS each, is paid only at delivery',
      'Only about 1 in 6 clients orders an album, 900 ILS; two years ago, when they chose together with her, it was half',
      'She edits about 120 pictures for each shoot though clients choose 25, about 5 hours of editing',
      'Families with a newborn are never contacted before the first birthday',
      'About 15 inquiries a month ask the price and she writes each answer from the start',
      'About 2 shoots a month move because of weather or a sick child, by many messages'
    ],
    tasks: [
      { task: 'reminding clients to choose pictures', fits: ['automate', 'prepare', 'change'] },
      { task: 'answering price inquiries', fits: ['prepare', 'automate'] },
      { task: 'offering albums and prints', fits: ['prepare', 'change', 'person'] },
      { task: 'contacting newborn families before the first birthday', fits: ['automate', 'prepare'] },
      { task: 'first sorting of the pictures before editing', fits: ['prepare', 'change', 'automate'] },
      { task: 'photographing and the final look of the editing', fits: ['person'] }
    ]
  },
  {
    id: 'cleaning', set: 'exam', area: 'גוש דן',
    telling: 'חברת ניקיון, משרדים וחדרי מדרגות, 14 עובדים. אני מנהל הכל ויש לי אחראית שטח אחת. חוזים חודשיים. כל יום מישהו לא מגיע ואני משלים',
    believes: 'people do not want to work and workers must be found faster',
    root: 'Nobody records what was agreed and done at each site, so problems are found only when a client complains or cancels; replacing workers hides that contracts are lost for missed work he never hears about in time.',
    monthly: [5000, 14000],
    facts: [
      'About 38 sites at an average of 1,900 ILS a month',
      'About 2 sites a month cancel, and most say only at the end that the work was not done as agreed',
      'What was agreed for each site is in his head and in old quotes',
      'About 5 absences a week; he finds a replacement by calling 6 or 7 people, about 40 minutes each time',
      'The replacement does not know the site and asks him on the phone',
      'The field manager visits each site about once in 6 weeks and writes nothing',
      'Hours are collected on WhatsApp and wages take him about 2 days a month',
      'About 7 building committees pay late, around 13,000 ILS'
    ],
    tasks: [
      { task: 'finding a replacement for an absent worker', fits: ['automate', 'prepare', 'change'] },
      { task: 'giving a worker the list of what to do at a site', fits: ['prepare', 'automate', 'change'] },
      { task: 'checking the work and asking the client before they complain', fits: ['automate', 'prepare', 'change'] },
      { task: 'collecting hours for wages', fits: ['automate', 'prepare'] },
      { task: 'chasing late payments', fits: ['automate', 'prepare'] },
      { task: 'a talk with an unhappy client or a worker', fits: ['person'] }
    ]
  },
  {
    id: 'rental', set: 'exam', area: 'עמק יזרעאל',
    telling: 'השכרת ציוד לאירועים: שולחנות, כיסאות, מפות, מתנפחים. אני, הבן שלי ונהג. מזמינים בטלפון, מביאים ואוספים. סופי שבוע מלאים עד הגג בעונה',
    believes: 'a second truck is needed',
    root: 'The order is taken by phone without the site, times and quantities fixed, and nothing is counted on return, so there are extra trips, disputes and missing equipment; the truck is busy with repeats, not with orders.',
    monthly: [6000, 15000],
    facts: [
      'About 45 orders a month in season at about 850 ILS',
      'About 9 orders a month need a second trip, for something forgotten or a place that was closed, 1.5 hours and fuel each',
      'About 70% of orders change by phone in the last three days',
      'Nothing is counted at the client\'s place on return; about 1,800 ILS a month of chairs and tablecloths is missing',
      'He takes no deposit, and about 3 orders a month are cancelled in the last two days',
      'Stock is in a notebook, and twice last season the same inflatable was promised to two clients',
      'About 25 calls a day ask only for price and whether something is free',
      'Schools and communities that ordered last year are not called before the season'
    ],
    tasks: [
      { task: 'answering price and availability calls', fits: ['automate', 'prepare'] },
      { task: 'confirming the order, place and times in writing', fits: ['automate', 'prepare', 'change'] },
      { task: 'keeping track of what is free on which date', fits: ['automate', 'prepare', 'change'] },
      { task: 'counting equipment on return', fits: ['change', 'prepare'] },
      { task: 'offering last year\'s clients to order again', fits: ['prepare', 'automate'] },
      { task: 'checking safety and setting up an inflatable', fits: ['person'] }
    ]
  },
  {
    id: 'physio', set: 'exam', area: 'כפר סבא',
    telling: 'קליניקת פיזיותרפיה, אני ועוד שתי מטפלות שכירות. כאבי גב, ספורטאים ואחרי ניתוח. חלק פרטי וחלק דרך ביטוחים. מזכירה חצי משרה',
    believes: 'the insurance companies pay too little and more private patients must be found',
    root: 'Patients leave when the pain drops, after 3 or 4 of about 8 planned treatments, because nobody shows them a plan or notices that they did not book again; the empty hours are blamed on demand.',
    monthly: [7000, 18000],
    facts: [
      'About 32 new patients a month; a private treatment is 320 ILS, an insurance one 180 ILS',
      'The plan is usually about 8 treatments and the average patient comes 4 times',
      'Nobody checks who did not book the next treatment',
      'The number of planned treatments is said in the room but not written for the patient',
      'About 6 empty hours a week for each therapist, mostly in the morning',
      'About 9 late cancellations a week, usually without a fee',
      'Insurance reports take the owner about 5 hours a week, in the evening',
      'Exercises are explained by hand and drawn on paper, and patients call to ask again'
    ],
    tasks: [
      { task: 'noticing and contacting patients who did not book again', fits: ['automate', 'prepare', 'change'] },
      { task: 'writing insurance reports', fits: ['prepare'] },
      { task: 'sending exercises after a treatment', fits: ['automate', 'prepare'] },
      { task: 'reminders and filling a cancelled hour', fits: ['automate', 'prepare'] },
      { task: 'giving the patient a written plan', fits: ['prepare', 'change'] },
      { task: 'examining and treating', fits: ['person'] }
    ]
  },
  {
    id: 'printshop', set: 'exam', area: 'באר שבע',
    telling: 'בית דפוס קטן ושילוט, 4 אנשים. כרטיסי ביקור, שלטים, מדבקות, חולצות. הרבה עסקים קטנים מהעיר וגם עמותות. לקוחות שולחים קבצים ורוצים להיום',
    believes: 'a newer and faster machine is needed',
    root: 'Files and details arrive wrong or missing and design corrections are given for free without a limit, so jobs stop and start again; the graphic designer is the bottleneck, not the machine.',
    monthly: [6000, 15000],
    facts: [
      'About 130 jobs a month at about 380 ILS',
      'About half of the files are not ready for printing and need fixing, about 25 minutes each, not charged',
      'A design job goes through 4 or 5 versions on WhatsApp while the price includes no number of versions',
      'About 5 jobs a month are printed again at the shop\'s cost because of a mistake nobody approved in writing, about 250 ILS each',
      'The machine stands idle about 3 hours a day while the designer is overloaded',
      'About 40% of jobs are marked urgent and nobody pays more for it',
      'Regular customers order the same thing again and each time the old file is searched for, about 15 minutes',
      'About 21,000 ILS is open from small businesses, nobody sends reminders'
    ],
    tasks: [
      { task: 'checking a file and asking for what is missing', fits: ['automate', 'prepare'] },
      { task: 'getting written approval before printing', fits: ['automate', 'prepare', 'change'] },
      { task: 'limiting and charging for corrections and urgent jobs', fits: ['change', 'prepare'] },
      { task: 'finding old files for a repeat order', fits: ['automate', 'prepare', 'change'] },
      { task: 'payment reminders', fits: ['automate', 'prepare'] },
      { task: 'the design idea and matching colours', fits: ['person'] }
    ]
  }
]

/** What the cheap model is told when it plays an owner. */
export const playOwner = owner => `You play a small business owner in Israel in a consulting visit. You are busy, a bit impatient and answer like a person
typing on a tablet: short, Hebrew, sometimes with a spelling mistake, often only one line. The facts of your business:
${owner.facts.map(fact => `- ${fact}`).join('\n')}
What you believe the problem is: ${owner.believes}.
What you have NOT noticed: ${owner.root}
Rules: give a fact only when the question really asks about it, and only that fact. Never state what you have not noticed; asked in general what the
problem is, you say what you believe it is. When choices are offered, pick the closest one word for word, then " | " and a few words when they add something.
For a number, give your number. When the question is vague or generic, give a vague, thin answer. If the facts do not cover it, make up something small and
ordinary that does not contradict them. When you are shown a thought and asked if it is right: "בדיוק ככה" when it fits the facts, otherwise "לא בדיוק:" and
one short correction.`
