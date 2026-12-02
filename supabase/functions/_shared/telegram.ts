// Ota-onalar uchun Telegram bot — sof mantiq (Deno va Vitest'da bir xil): buyruqlar, matnlar (o'zbek/rus),
// ulash havolasi kodi (HMAC), xabar matnlari va Bot API mijozi (fetch tashqaridan beriladi).
import type { FetchLike } from './eskiz.ts'
import { safeEqual } from './hash.ts'
import { isRecord } from './payments.ts'

export type Lang = 'uz' | 'ru'
export type Keyboard = 'menu' | 'contact' | 'remove'

export interface BotReply {
  chatId: number
  text: string
  keyboard: Keyboard
  // Tugmalar shu tilda chiqadi
  lang: Lang
  // Xabar ostidagi havola tugmalari (QA-13: to'lov havolasi xom URL emas, "💳 To'lash" tugmasi)
  buttons?: LinkButton[]
}

export interface LinkButton {
  text: string
  url: string
}

export interface LinkedStudent {
  customerId: string
  name: string
  lang: Lang
}

// generated/engine.d.ts dagi CustomerReport bilan bir xil shakl
export interface StudentReport {
  customerId: string
  name: string
  debt: number
  advance: number
  monthly: number
  link: string | null
  currency: string
  // Qarz guruh bo'yicha va to'lanmagan oylar (engine.customerReports)
  debtParts?: Array<{ label: string; debt: number; months: string[] }>
  // v13: oxirgi baholar (engine.customerReports)
  grades?: Array<{ title: string; date: string; score: number; maxScore: number; group: string }>
  // v1.3.2: uy vazifalari (engine.customerReports)
  homework?: Array<{ title: string; due: string; note: string; done: boolean; group: string }>
  groups: Array<{ name: string; days: string[]; startTime: string; endTime: string; room: string }>
  // Davomat faqat ikki holatda (ilova bilan bir xil): eski "kechikdi" — keldi, "sababli" — kelmadi
  attendance: { present: number; absent: number; rate: number | null; recent: Array<{ date: string; status: 'present' | 'absent'; group: string }> }
}

// "To'lov qabul qilindi" xabari uchun: to'lovdan keyingi holat
export interface Balance {
  debt: number
  advance: number
}

export interface BotStore {
  linkByCode: (code: string, chatId: number, lang: Lang) => Promise<LinkedStudent | null>
  linkByPhone: (phone: string, chatId: number, lang: Lang) => Promise<LinkedStudent[]>
  linked: (chatId: number) => Promise<LinkedStudent[]>
  unlink: (chatId: number) => Promise<number>
  setLang: (chatId: number, lang: Lang) => Promise<void>
  reports: (customerIds: string[], lang: Lang) => Promise<StudentReport[]>
}

const TEXT = {
  uz: {
    welcome: (org: string) => `Assalomu alaykum! Bu ${org.trim() ? `"${org.trim()}" ` : ''}o'quv markazining boti.\nFarzandingizni ulash uchun pastdagi tugma bilan telefon raqamingizni yuboring (markazda yozilgan raqam) yoki markaz bergan havolani oching.`,
    linked: (names: string) => `✅ Ulandi: ${names}.\nEndi dars qoldirilsa va to'lov qabul qilinsa xabar olasiz. Tugmalar: qarz, davomat, jadval.`,
    notFound: 'Bu raqam bo\'yicha o\'quvchi topilmadi. Markazdan ulash havolasini so\'rang.',
    badCode: 'Havola noto\'g\'ri yoki eskirgan. Markazdan yangisini so\'rang yoki telefon raqamingizni yuboring.',
    notLinked: 'Avval farzandingizni ulang: telefon raqamingizni yuboring.',
    foreignContact: 'Iltimos, o\'zingizning raqamingizni yuboring (pastdagi tugma orqali).',
    stopped: 'Xabarlar to\'xtatildi. Qayta ulash: /start',
    lang: 'Til: o\'zbekcha 🇺🇿',
    help: 'Tugmalar: 💳 Qarz · 📅 Davomat · 📊 Baholar · 📝 Vazifalar · 🗓 Jadval · 📞 Markaz · 🌐 Til. To\'xtatish: /stop',
    buttons: { debt: '💳 Qarz', attendance: '📅 Davomat', grades: '📊 Baholar', homework: '📝 Vazifalar', schedule: '🗓 Jadval', lang: '🌐 Til', center: '📞 Markaz', contact: '📱 Telefon raqamni yuborish' },
    grades: (name: string) => `${name} — oxirgi baholar:`,
    noGrades: (name: string) => `${name}: hali baho qo'yilmagan`,
    homework: (name: string) => `${name} — uy vazifalari:`,
    noHomework: (name: string) => `${name}: hozircha uy vazifasi yo'q`,
    due: (date: string) => `muddati ${date}`,
    hwDone: 'bajarildi ✅',
    hwOpen: 'bajarilmagan',
    center: (name: string, lines: string[]) => [`📞 ${name || 'O\'quv markazi'}`, ...lines].join('\n'),
    noCenterInfo: 'Markaz telefoni hali kiritilmagan. Savollar bo\'lsa, markazga keling.',
    centerPhone: (phone: string) => `Telefon: ${phone}`,
    centerAddress: (address: string) => `Manzil: ${address}`,
    days: ['Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha', 'Ya'],
    debt: (name: string, money: string) => `${name}: qarz ${money}`,
    noDebt: (name: string) => `${name}: qarz yo'q ✅`,
    advance: (money: string) => `oldindan to'langan: ${money}`,
    pay: (link: string) => `To'lash: ${link}`,
    payButton: '💳 To\'lash',
    attendance: (name: string, p: number, a: number, rate: string) => `${name} — oxirgi 30 kun: keldi ${p}, kelmadi ${a} (${rate})`,
    noLessons: (name: string) => `${name}: oxirgi 30 kunda davomat yo'q`,
    status: { present: 'Keldi', absent: 'Kelmadi' } as Record<string, string>,
    schedule: (name: string) => `${name}:`,
    noGroups: (name: string) => `${name}: hozir guruhda emas`,
    room: (room: string) => `${room}`,
    absenceToday: (name: string, group: string) => `⚠️ ${name} bugun darsga kelmadi (${group}).`,
    absence: (name: string, group: string, date: string) => `⚠️ ${name} ${date} kuni darsga kelmadi (${group}).`,
    payment: (name: string, money: string, via: string) => `✅ To'lov qabul qilindi: ${money}${via} — ${name}. Rahmat!`,
    remaining: (money: string) => `Qolgan qarz: ${money}`,
    grade: (name: string, title: string, score: string, group: string) => `📊 ${name}: «${title}» — ${score}${group ? ` (${group})` : ''}`,
    settled: 'Qarz yo\'q ✅',
    debtPart: (label: string, money: string, months: string) => `• ${label}: ${money}${months ? ` (${months})` : ''}`,
    currency: 'so\'m',
  },
  ru: {
    welcome: (org: string) => `Здравствуйте! Это бот учебного центра${org.trim() ? ` «${org.trim()}»` : ''}.\nЧтобы подключить ребёнка, отправьте свой номер телефона кнопкой ниже (номер, записанный в центре) или откройте ссылку от центра.`,
    linked: (names: string) => `✅ Подключено: ${names}.\nТеперь вы будете получать сообщения о пропусках и поступивших оплатах. Кнопки: долг, посещаемость, расписание.`,
    notFound: 'По этому номеру ученик не найден. Попросите в центре ссылку для подключения.',
    badCode: 'Ссылка неверна или устарела. Попросите в центре новую или отправьте свой номер телефона.',
    notLinked: 'Сначала подключите ребёнка: отправьте свой номер телефона.',
    foreignContact: 'Пожалуйста, отправьте свой собственный номер (кнопкой ниже).',
    stopped: 'Сообщения отключены. Подключиться снова: /start',
    lang: 'Язык: русский 🇷🇺',
    help: 'Кнопки: 💳 Долг · 📅 Посещаемость · 📊 Оценки · 📝 Задания · 🗓 Расписание · 📞 Центр · 🌐 Язык. Отключить: /stop',
    buttons: { debt: '💳 Долг', attendance: '📅 Посещаемость', grades: '📊 Оценки', homework: '📝 Задания', schedule: '🗓 Расписание', lang: '🌐 Язык', center: '📞 Центр', contact: '📱 Отправить номер телефона' },
    grades: (name: string) => `${name} — последние оценки:`,
    noGrades: (name: string) => `${name}: оценок пока нет`,
    homework: (name: string) => `${name} — домашние задания:`,
    noHomework: (name: string) => `${name}: домашних заданий пока нет`,
    due: (date: string) => `срок ${date}`,
    hwDone: 'выполнено ✅',
    hwOpen: 'не выполнено',
    center: (name: string, lines: string[]) => [`📞 ${name || 'Учебный центр'}`, ...lines].join('\n'),
    noCenterInfo: 'Телефон центра пока не указан. По вопросам обращайтесь в центр.',
    centerPhone: (phone: string) => `Телефон: ${phone}`,
    centerAddress: (address: string) => `Адрес: ${address}`,
    days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    debt: (name: string, money: string) => `${name}: долг ${money}`,
    noDebt: (name: string) => `${name}: долга нет ✅`,
    advance: (money: string) => `оплачено вперёд: ${money}`,
    pay: (link: string) => `Оплатить: ${link}`,
    payButton: '💳 Оплатить',
    attendance: (name: string, p: number, a: number, rate: string) => `${name} — за 30 дней: был ${p}, не был ${a} (${rate})`,
    noLessons: (name: string) => `${name}: за последние 30 дней посещаемости нет`,
    status: { present: 'Был', absent: 'Не был' } as Record<string, string>,
    schedule: (name: string) => `${name}:`,
    noGroups: (name: string) => `${name}: сейчас не в группе`,
    room: (room: string) => `${room}`,
    absenceToday: (name: string, group: string) => `⚠️ ${name}: сегодня пропуск урока (${group}).`,
    absence: (name: string, group: string, date: string) => `⚠️ ${name}: пропуск урока ${date} (${group}).`,
    payment: (name: string, money: string, via: string) => `✅ Оплата получена: ${money}${via} — ${name}. Спасибо!`,
    remaining: (money: string) => `Остаток долга: ${money}`,
    grade: (name: string, title: string, score: string, group: string) => `📊 ${name}: «${title}» — ${score}${group ? ` (${group})` : ''}`,
    settled: 'Долга нет ✅',
    debtPart: (label: string, money: string, months: string) => `• ${label}: ${money}${months ? ` (${months})` : ''}`,
    currency: 'сум',
  },
} as const

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export function money(amount: number, currency: string, lang: Lang): string {
  const grouped = String(Math.round(Math.abs(amount))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return currency === 'USD' ? `$${grouped}` : `${grouped} ${TEXT[lang].currency}`
}

// 'YYYY-MM-DD' -> 'DD.MM.YYYY'
const displayDate = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`

type Command = 'start' | 'stop' | 'lang' | 'debt' | 'attendance' | 'grades' | 'homework' | 'schedule' | 'center' | 'other'

export function parseInput(text: string): { command: Command; arg: string } {
  const value = text.trim()
  const [head, ...rest] = value.split(/\s+/)
  const lower = (head ?? '').toLowerCase().replace(/@\w+$/, '')
  const arg = rest.join(' ')
  const button = (key: 'debt' | 'attendance' | 'grades' | 'homework' | 'schedule' | 'lang' | 'center') => value === TEXT.uz.buttons[key] || value === TEXT.ru.buttons[key]
  if (lower === '/start') return { command: 'start', arg }
  if (lower === '/stop') return { command: 'stop', arg: '' }
  if (lower === '/til' || lower === '/lang' || button('lang')) return { command: 'lang', arg: '' }
  if (lower === '/qarz' || lower === '/debt' || button('debt')) return { command: 'debt', arg: '' }
  if (lower === '/davomat' || button('attendance')) return { command: 'attendance', arg: '' }
  if (lower === '/jadval' || button('schedule')) return { command: 'schedule', arg: '' }
  if (lower === '/baholar' || lower === '/grades' || button('grades')) return { command: 'grades', arg: '' }
  if (lower === '/vazifa' || lower === '/homework' || button('homework')) return { command: 'homework', arg: '' }
  if (lower === '/aloqa' || lower === '/markaz' || lower === '/contact' || button('center')) return { command: 'center', arg: '' }
  return { command: 'other', arg: '' }
}

export function formatReports(kind: 'debt' | 'attendance' | 'grades' | 'homework' | 'schedule', reports: readonly StudentReport[], lang: Lang): string {
  const t = TEXT[lang]
  return reports
    .map((r) => {
      if (kind === 'debt') {
        const lines = [r.debt > 0 ? t.debt(r.name, money(r.debt, r.currency, lang)) : t.noDebt(r.name)]
        if (r.debt === 0 && r.advance > 0) lines.push(t.advance(money(r.advance, r.currency, lang)))
        // Qaysi guruh va qaysi oylar uchun (bitta guruhda ham oylar ko'rsatiladi)
        const parts = r.debt > 0 ? (r.debtParts ?? []) : []
        for (const p of parts) lines.push(t.debtPart(p.label, money(p.debt, r.currency, lang), p.months.join(', ')))
        // To'lov havolasi — xabar ostidagi tugma (payButtons), matnda uzun URL yo'q
        return lines.join('\n')
      }
      if (kind === 'homework') {
        const list = r.homework ?? []
        if (list.length === 0) return t.noHomework(r.name)
        return [
          t.homework(r.name),
          ...list.map((h) => `• ${h.title} — ${t.due(displayDate(h.due).slice(0, 5))}, ${h.done ? t.hwDone : t.hwOpen} (${h.group})${h.note ? `\n  ${h.note}` : ''}`),
        ].join('\n')
      }
      if (kind === 'grades') {
        const grades = r.grades ?? []
        if (grades.length === 0) return t.noGrades(r.name)
        const score = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))
        return [t.grades(r.name), ...grades.map((g) => `• ${displayDate(g.date).slice(0, 5)} — ${g.title}: ${score(g.score)}/${score(g.maxScore)} (${g.group})`)].join('\n')
      }
      if (kind === 'attendance') {
        const a = r.attendance
        if (a.present + a.absent === 0) return t.noLessons(r.name)
        // attendanceRate — foizda (0–100)
        const rate = a.rate === null ? '—' : `${Math.round(a.rate)}%`
        const recent = a.recent.map((x) => `• ${displayDate(x.date).slice(0, 5)} — ${t.status[x.status] ?? x.status} (${x.group})`)
        return [t.attendance(r.name, a.present, a.absent, rate), ...recent].join('\n')
      }
      if (r.groups.length === 0) return t.noGroups(r.name)
      const lines = r.groups.map((g) => {
        const days = WEEKDAYS.flatMap((d, i) => (g.days.includes(d) ? [t.days[i]] : [])).join(', ')
        return `• ${g.name} — ${days} ${g.startTime}–${g.endTime}${g.room ? `, ${t.room(g.room)}` : ''}`
      })
      return [t.schedule(r.name), ...lines].join('\n')
    })
    .join('\n\n')
}

// Qarz javobi ostidagi tugmalar: har qarzdor o'quvchi uchun "💳 To'lash" (bir nechta farzand — ismi bilan)
export function payButtons(reports: readonly StudentReport[], lang: Lang): LinkButton[] {
  const withLink = reports.filter((r) => r.link && r.debt > 0)
  return withLink.map((r) => ({
    text: withLink.length > 1 ? `${TEXT[lang].payButton} — ${r.name}` : `${TEXT[lang].payButton} ${money(r.debt, r.currency, lang)}`,
    url: r.link as string,
  }))
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// Navbatdagi xabar (cron): dars qoldirildi yoki to'lov qabul qilindi
export function notificationText(
  item: { kind: 'absence' | 'payment' | 'grade'; payload: Record<string, unknown> },
  ctx: { name: string; groupName: string; currency: string; today: string; balance?: Balance | null },
  lang: Lang,
): string {
  const t = TEXT[lang]
  if (item.kind === 'absence') {
    const date = typeof item.payload.date === 'string' ? item.payload.date.slice(0, 10) : ''
    return date === ctx.today || !date ? t.absenceToday(ctx.name, ctx.groupName) : t.absence(ctx.name, ctx.groupName, displayDate(date))
  }
  if (item.kind === 'grade') {
    const score = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))
    const title = typeof item.payload.title === 'string' ? item.payload.title : ''
    return t.grade(ctx.name, title, `${score(Number(item.payload.score) || 0)}/${score(Number(item.payload.max_score) || 0)}`, ctx.groupName)
  }
  const provider = item.payload.provider === 'payme' ? ' (Payme)' : item.payload.provider === 'click' ? ' (Click)' : ''
  const text = t.payment(ctx.name, money(Number(item.payload.amount) || 0, ctx.currency, lang), provider)
  // To'lovdan keyingi qoldiq: qarz qolgan bo'lsa — summasi, yo'q bo'lsa — "Qarz yo'q" (avans bo'lsa — u ham)
  if (!ctx.balance) return text
  if (ctx.balance.debt > 0) return `${text}\n${t.remaining(money(ctx.balance.debt, ctx.currency, lang))}`
  const advance = ctx.balance.advance > 0 ? `\n${capitalize(t.advance(money(ctx.balance.advance, ctx.currency, lang)))}` : ''
  return `${text}\n${t.settled}${advance}`
}

// center — markaz telefoni va manzili (QA-13: "Markaz bilan bog'lanish" tugmasi)
export async function handleUpdate(update: unknown, store: BotStore, orgName: string, center: { phone?: string; address?: string } = {}): Promise<BotReply[]> {
  if (!isRecord(update) || !isRecord(update.message)) return []
  const message = update.message
  const chat = isRecord(message.chat) ? message.chat : null
  // Faqat shaxsiy chat (guruhlarda ishlamaydi)
  if (!chat || typeof chat.id !== 'number' || chat.type !== 'private') return []
  const chatId = chat.id
  const from = isRecord(message.from) ? message.from : {}
  const linked = await store.linked(chatId)
  const lang: Lang = linked[0]?.lang ?? (from.language_code === 'ru' ? 'ru' : 'uz')
  const t = TEXT[lang]
  const reply = (text: string, keyboard: Keyboard): BotReply[] => [{ chatId, text, keyboard, lang }]
  const names = (list: readonly LinkedStudent[]) => list.map((s) => s.name).join(', ')

  if (isRecord(message.contact)) {
    const contact = message.contact
    if (typeof contact.user_id !== 'number' || contact.user_id !== from.id) return reply(t.foreignContact, 'contact')
    const students = await store.linkByPhone(String(contact.phone_number ?? ''), chatId, lang)
    return students.length > 0 ? reply(t.linked(names(students)), 'menu') : reply(t.notFound, 'contact')
  }

  const { command, arg } = parseInput(typeof message.text === 'string' ? message.text : '')
  switch (command) {
    case 'start': {
      if (arg) {
        const student = await store.linkByCode(arg, chatId, lang)
        return student ? reply(t.linked(names([...linked.filter((s) => s.customerId !== student.customerId), student])), 'menu') : reply(t.badCode, 'contact')
      }
      return linked.length > 0 ? reply(`${t.linked(names(linked))}\n\n${t.help}`, 'menu') : reply(t.welcome(orgName), 'contact')
    }
    case 'stop':
      await store.unlink(chatId)
      return reply(t.stopped, 'remove')
    case 'lang': {
      if (linked.length === 0) return reply(t.notLinked, 'contact')
      const next: Lang = lang === 'uz' ? 'ru' : 'uz'
      await store.setLang(chatId, next)
      return [{ chatId, text: `${TEXT[next].lang}\n${TEXT[next].help}`, keyboard: 'menu', lang: next }]
    }
    case 'debt':
    case 'attendance':
    case 'grades':
    case 'homework':
    case 'schedule': {
      if (linked.length === 0) return reply(t.notLinked, 'contact')
      const reports = await store.reports(
        linked.map((s) => s.customerId),
        lang,
      )
      const text = formatReports(command, reports, lang) || t.notLinked
      const buttons = command === 'debt' ? payButtons(reports, lang) : []
      return [{ chatId, text, keyboard: 'menu', lang, ...(buttons.length ? { buttons } : {}) }]
    }
    case 'center': {
      const lines = [center.phone ? t.centerPhone(center.phone) : '', center.address ? t.centerAddress(center.address) : ''].filter(Boolean)
      return reply(lines.length ? t.center(orgName, lines) : t.noCenterInfo, linked.length > 0 ? 'menu' : 'contact')
    }
    default:
      return linked.length > 0 ? reply(t.help, 'menu') : reply(t.welcome(orgName), 'contact')
  }
}

// ===== Ulash havolasi: https://t.me/<bot>?start=<kod>. Kod = HMAC-SHA256(maxfiy, mijoz id)[0..12] + mijoz id =====
const encoder = new TextEncoder()

async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data)))
  return [...signature].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const CODE_ID = /^[A-Za-z0-9_-]{1,52}$/

export async function linkCode(secret: string, customerId: string): Promise<string | null> {
  if (!CODE_ID.test(customerId)) return null
  return `${(await hmacHex(secret, customerId)).slice(0, 12)}${customerId}`
}

export async function parseLinkCode(secret: string, code: string): Promise<string | null> {
  if (!/^[0-9a-f]{12}/.test(code)) return null
  const id = code.slice(12)
  if (!CODE_ID.test(id)) return null
  const expected = (await hmacHex(secret, id)).slice(0, 12)
  return safeEqual(expected, code.slice(0, 12)) ? id : null
}

// ===== Bot API =====
export function keyboardMarkup(keyboard: Keyboard, lang: Lang): Record<string, unknown> {
  const b = TEXT[lang].buttons
  if (keyboard === 'menu')
    return { keyboard: [[{ text: b.debt }, { text: b.attendance }], [{ text: b.grades }, { text: b.homework }], [{ text: b.schedule }, { text: b.center }], [{ text: b.lang }]], resize_keyboard: true }
  if (keyboard === 'contact') return { keyboard: [[{ text: b.contact, request_contact: true }]], resize_keyboard: true, one_time_keyboard: true }
  return { remove_keyboard: true }
}

export interface TelegramResult {
  ok: boolean
  status: number
  result?: unknown
  description: string
}

export function telegramApi(token: string, fetchImpl: FetchLike) {
  const call = async (method: string, payload: Record<string, unknown>): Promise<TelegramResult> => {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data: unknown = await res.json().catch(() => null)
    return {
      ok: isRecord(data) && data.ok === true,
      status: res.status,
      result: isRecord(data) ? data.result : undefined,
      description: isRecord(data) && typeof data.description === 'string' ? data.description : '',
    }
  }
  return {
    getMe: () => call('getMe', {}),
    setWebhook: (url: string, secretToken: string) => call('setWebhook', { url, secret_token: secretToken, allowed_updates: ['message'], drop_pending_updates: true }),
    deleteWebhook: () => call('deleteWebhook', {}),
    // buttons berilsa — xabar ostida havola tugmalari (inline); pastki menyu oldingi xabardan saqlanib turadi
    sendMessage: (chatId: number, text: string, keyboard: Keyboard | null, lang: Lang, buttons?: readonly LinkButton[]) =>
      call('sendMessage', {
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
        ...(buttons && buttons.length
          ? { reply_markup: { inline_keyboard: buttons.map((b) => [{ text: b.text, url: b.url }]) } }
          : keyboard
            ? { reply_markup: keyboardMarkup(keyboard, lang) }
            : {}),
      }),
  }
}
