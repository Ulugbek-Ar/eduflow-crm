// Demo markaz ma'lumoti (alohida bo'lak: generator faqat demo ochilganda yuklanadi — landing va ilovaning
// boshlang'ich JS hajmiga qo'shilmaydi)
import { DEFAULT_SETTINGS, DEMO_CONTACTS } from '../../constants/mockData'
import type { StoredData } from '../storage.service'
import { getLang } from '../../i18n'
import { withDemoBranches } from './branches'
import { russianDemo } from './russian'
import { demoExams } from './exams'
import { generateDemo } from './generator'

// lang — demo matnlari tili (Web Worker'da i18n holati yo'q — chaqiruvchi beradi)
export function createMockData(now: Date = new Date(), lang: 'uz' | 'ru' = getLang()): StoredData {
  const { customers, transactions, courses, teachers, groups, enrollments, attendance, lessonExceptions } = generateDemo(now)
  const data = withDemoBranches({ customers, transactions, courses, settings: { ...DEFAULT_SETTINGS, ...DEMO_CONTACTS }, teachers, groups, enrollments, attendance, lessonExceptions, exams: demoExams(groups, enrollments, now) }, now)
  // Rus interfeysida demo markaz matnlari ham ruscha
  return lang === 'ru' ? russianDemo(data) : data
}
