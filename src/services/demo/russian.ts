// Rus tilidagi demo: demo markaz matnlari (kurslar, guruhlar, xonalar, filiallar, izohlar, xarajatlar) ruscha.
// Odamlar ismlari o'zgarmaydi. Kurs nomi mijoz "qiziqqan kursi" bilan bir xil almashtiriladi (to'lovni guruhga
// bog'lash kurs nomi bo'yicha — utils/attribution.ts)
import type { StoredData } from '../storage.service'

// Uzunroq iboralar birinchi (qisqasi uzunining ichida bo'lsa ham to'g'ri almashsin)
const PHRASES: ReadonlyArray<readonly [string, string]> = [
  // Kurslar
  ['Ingliz tili (IELTS)', 'Английский язык (IELTS)'],
  ['Frontend dasturlash', 'Frontend-разработка'],
  ['Python asoslari', 'Основы Python'],
  ['Matematika (DTM)', 'Математика (ДТМ)'],
  ['Individual konsultatsiya', 'Индивидуальная консультация'],
  ['Grafik dizayn', 'Графический дизайн'],
  ['Koreys tili', 'Корейский язык'],
  ['Rus tili', 'Русский язык'],
  ['Ingliz tili', 'Английский язык'],
  ['Matematika', 'Математика'],
  // Guruhlar va xonalar
  ['DTM ertalabki', 'ДТМ утренняя'],
  ['DTM kunduzgi', 'ДТМ дневная'],
  ['ertalabki', 'утренняя'],
  ['kechki', 'вечерняя'],
  ['boshlang\'ich', 'начальная'],
  ['-guruh', '-я группа'],
  ['Kompyuter xonasi', 'Компьютерный класс'],
  ['-xona', ' каб.'],
  // Filiallar
  ['Chilonzor filiali', 'Филиал Чиланзар'],
  ['Yunusobod filiali', 'Филиал Юнусабад'],
  ['Toshkent, Chilonzor 9-kvartal', 'Ташкент, Чиланзар, 9-квартал'],
  ['Toshkent, Yunusobod 4-mavze', 'Ташкент, Юнусабад, 4-квартал'],
  ['Toshkent sh., Chilonzor tumani', 'г. Ташкент, Чиланзарский район'],
  ['Namuna markaz', 'Демо-центр'],
  // Izohlar
  ['Kechki guruhni so\'radi', 'Спрашивал вечернюю группу'],
  ['Ota-onasi qo\'ng\'iroq qiladi', 'Родители перезвонят'],
  ['Narxni so\'radi, o\'ylab ko\'radi', 'Спросил цену, подумает'],
  ['Sinov darsiga yozildi', 'Записался на пробный урок'],
  ['Do\'sti tavsiya qilgan', 'Порекомендовал друг'],
  ['Shanba kunlari qulay', 'Удобно по субботам'],
  ['qisman to\'lov', 'частичная оплата'],
  ['to\'lashga va\'da berdi', 'обещал оплатить'],
  ['(xato kiritilgan, bekor qilindi)', '(внесено ошибочно, отменено)'],
  ['Xona ijarasi', 'Аренда помещения'],
  ['Elektr, gaz va internet', 'Электричество, газ и интернет'],
  ['Instagram target reklama', 'Таргетированная реклама в Instagram'],
  ['Telegram kanalda reklama', 'Реклама в Telegram-канале'],
  ['Sayt va Google reklama', 'Сайт и реклама в Google'],
  ['Proyektor va o\'quv jihozlari', 'Проектор и учебное оборудование'],
  ['Maosh:', 'Зарплата:'],
  ['Oylik nazorat', 'Ежемесячный контроль'],
  ['Uy vazifasi: 1-mavzu mashqlari', 'Домашнее задание: упражнения по теме 1'],
  ['Uy vazifasi: 2-mavzu', 'Домашнее задание: тема 2'],
  ['Darslikdagi 1–10 mashqlar', 'Упражнения 1–10 из учебника'],
  ['Yangi so\'zlarni yodlash va 3 ta gap tuzish', 'Выучить новые слова и составить 3 предложения'],
  ['O\'qituvchi kasal', 'Преподаватель болеет'],
  ['Bayram:', 'Праздник:'],
  ['Yangi yil', 'Новый год'],
  ['Xotin-qizlar kuni', 'Международный женский день'],
  ['Navro\'z', 'Навруз'],
  ['Xotira va qadrlash kuni', 'День памяти и почестей'],
  ['Mustaqillik kuni', 'День независимости'],
  ['O\'qituvchilar kuni', 'День учителя'],
  ['Konstitutsiya kuni', 'День Конституции'],
  // Oylar (izohlarda: "IELTS — noyabr 2026")
  ['yanvar', 'январь'],
  ['fevral', 'февраль'],
  ['mart', 'март'],
  ['aprel', 'апрель'],
  ['may', 'май'],
  ['iyun', 'июнь'],
  ['iyul', 'июль'],
  ['avgust', 'август'],
  ['sentabr', 'сентябрь'],
  ['oktabr', 'октябрь'],
  ['noyabr', 'ноябрь'],
  ['dekabr', 'декабрь'],
]

const MONTH = /^(yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|oktabr|noyabr|dekabr)$/

export function russianText(text: string): string {
  let out = text
  for (const [uz, ru] of PHRASES) {
    if (MONTH.test(uz)) {
      // Oy nomi — faqat alohida so'z sifatida ("may" boshqa so'z ichida almashmasin)
      out = out.replace(new RegExp(`(^|[\\s—])${uz}(?=\\s\\d{4}|$)`, 'g'), `$1${ru}`)
    } else out = out.split(uz).join(ru)
  }
  return out
}

export function russianDemo(data: StoredData): StoredData {
  const t = russianText
  return {
    ...data,
    settings: { ...data.settings, orgName: t(data.settings.orgName), address: t(data.settings.address) },
    courses: data.courses.map((c) => ({ ...c, name: t(c.name) })),
    customers: data.customers.map((c) => ({ ...c, course: t(c.course), ...(c.note !== undefined ? { note: t(c.note) } : {}) })),
    transactions: data.transactions.map((x) => ({ ...x, note: t(x.note) })),
    teachers: data.teachers.map((x) => ({ ...x, subjects: x.subjects.map(t) })),
    groups: data.groups.map((g) => ({ ...g, name: t(g.name), room: t(g.room) })),
    lessonExceptions: data.lessonExceptions.map((e) => ({ ...e, reason: t(e.reason) })),
    branches: data.branches.map((b) => ({ ...b, name: t(b.name), address: t(b.address) })),
    exams: data.exams.map((e) => ({ ...e, title: t(e.title), ...(e.note ? { note: t(e.note) } : {}) })),
  }
}
