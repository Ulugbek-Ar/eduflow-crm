// @vitest-environment jsdom
// Moliya raqamlarini mustaqil tekshirish: kichik markaz, natijalar QO'LDA hisoblangan (formulaga emas, javobga
// solishtiriladi). Maosh (README → "O'qituvchi maoshi"), manba samaradorligi (CPL, ROI, konversiya) va bosh sahifa KPI.
import { describe, expect, it } from 'vitest'
import type { Course } from '../types/course.types'
import type { Enrollment, Group } from '../types/group.types'
import type { Teacher } from '../types/teacher.types'
import { makeCustomer, makeTransaction } from '../test/helpers'
import { customPeriod, overviewKpis, sourcePerformance, totalPerformance } from './analytics'
import { payrollReport, payrollTotals } from './payroll'

const at = '2026-08-01T00:00:00.000Z'
const courses: Course[] = [
  { id: 'k1', name: 'IELTS', type: 'course', durationMonths: 6, monthlyPrice: 650_000, status: 'active', createdAt: at },
  { id: 'k2', name: 'Matematika', type: 'course', durationMonths: 6, monthlyPrice: 500_000, status: 'active', createdAt: at },
]
const teacher = (id: string, name: string, payRule: Teacher['payRule']): Teacher => ({ id, name, phone: '', subjects: [], payRule, status: 'active', createdAt: at })
const teachers = [
  teacher('tA', 'Aziza', { type: 'percent', percent: 40 }),
  teacher('tB', 'Bobur', { type: 'fixed', amount: 3_000_000 }),
  teacher('tC', 'Sardor', { type: 'perStudent', amount: 150_000 }),
]
const group = (id: string, courseId: string, teacherId: string): Group => ({
  id, name: id, courseId, teacherId, room: '', days: ['mon'], startTime: '09:00', endTime: '10:00', capacity: 20, startDate: '2026-08-01', status: 'active', createdAt: at,
})
const groups = [group('g1', 'k1', 'tA'), group('g2', 'k2', 'tA'), group('g3', 'k1', 'tB'), group('g4', 'k2', 'tC')]
const enr = (id: string, customerId: string, groupId: string, startDate: string, patch: Partial<Enrollment> = {}): Enrollment => ({ id, customerId, groupId, startDate, status: 'active', createdAt: at, ...patch })
const enrollments = [
  enr('e1', 'c1', 'g1', '2026-09-01'),
  enr('e2', 'c2', 'g2', '2026-10-01'),
  enr('e3', 'c3', 'g3', '2026-09-01'),
  // Oy o'rtasida qo'shildi — shu oy faol
  enr('e4', 'c4', 'g4', '2026-11-15'),
  // Oktyabrdan beri pauzada (tugash sanasisiz) — noyabr butunlay pauzada, hisoblanmaydi
  enr('e5', 'c5', 'g4', '2026-09-01', { status: 'paused', pausedFrom: '2026-10-20' }),
  // Oktyabr oxirida ketgan — noyabrda hisoblanmaydi
  enr('e6', 'c6', 'g4', '2026-08-01', { status: 'left', endDate: '2026-10-31' }),
  // c1 ikkinchi guruhda ham (matematika)
  enr('e7', 'c1', 'g4', '2026-11-01'),
]
const customers = [
  makeCustomer({ id: 'c1', name: 'C1', course: 'IELTS', source: 'instagram', createdAt: '2026-08-01T10:00:00.000Z' }),
  makeCustomer({ id: 'c2', name: 'C2', course: 'Matematika', source: 'website', createdAt: '2026-10-01T10:00:00.000Z' }),
  makeCustomer({ id: 'c3', name: 'C3', course: 'IELTS', source: 'website', createdAt: '2026-08-15T10:00:00.000Z' }),
  makeCustomer({ id: 'c4', name: 'C4', course: 'Matematika', source: 'instagram', status: 'paid', createdAt: '2026-11-10T10:00:00.000Z' }),
  makeCustomer({ id: 'c5', name: 'C5', course: 'Matematika', source: 'website', createdAt: '2026-08-20T10:00:00.000Z' }),
  makeCustomer({ id: 'c6', name: 'C6', course: 'IELTS', source: 'website', createdAt: '2026-08-20T10:00:00.000Z' }),
  makeCustomer({ id: 'c7', name: 'C7', source: 'instagram', status: 'new', createdAt: '2026-11-12T10:00:00.000Z' }),
  makeCustomer({ id: 'c8', name: 'C8', source: 'telegram', status: 'paid', createdAt: '2026-11-13T10:00:00.000Z' }),
  makeCustomer({ id: 'c9', name: 'C9', source: 'instagram', status: 'thinking', createdAt: '2026-11-14T10:00:00.000Z' }),
]
const income = (id: string, customerId: string, amount: number, date: string, patch = {}) =>
  makeTransaction({ id, customerId, customerName: customerId, amount, date: `${date}T07:00:00.000Z`, ...patch })
const expense = (id: string, amount: number, date: string, patch = {}) =>
  makeTransaction({ id, type: 'expense', category: 'salary', customerId: undefined, customerName: undefined, amount, date: `${date}T07:00:00.000Z`, ...patch })
const transactions = [
  income('t1', 'c1', 650_000, '2026-11-05', { enrollmentId: 'e1' }),
  // O'qish ko'rsatilmagan: c2 kursi (Matematika) bo'yicha faol o'qishi — e2 (g2, Aziza)
  income('t2', 'c2', 500_000, '2026-11-06'),
  // Kutilmoqda — hisoblanmaydi
  income('t3', 'c2', 500_000, '2026-11-08', { enrollmentId: 'e2', status: 'pending' }),
  income('t4', 'c3', 650_000, '2026-11-07', { enrollmentId: 'e3' }),
  // c1 ikki guruhda: kursi IELTS — e1 (Aziza)
  income('t5', 'c1', 400_000, '2026-11-20'),
  // Oktyabr — noyabrga kirmaydi
  income('t6', 'c1', 650_000, '2026-10-28', { enrollmentId: 'e1' }),
  income('t7', 'c4', 300_000, '2026-11-16', { enrollmentId: 'e4' }),
  // Maosh to'lovlari
  expense('s1', 1_000_000, '2026-11-28', { teacherId: 'tA', period: '2026-11' }),
  expense('s2', 500_000, '2026-11-02', { teacherId: 'tA', period: '2026-10' }),
  expense('s3', 200_000, '2026-11-28', { teacherId: 'tA', period: '2026-11', status: 'pending' }),
  // Davr ko'rsatilmagan — sana oyi (noyabr)
  expense('s4', 3_000_000, '2026-11-25', { teacherId: 'tB' }),
  // Marketing
  expense('m1', 600_000, '2026-11-03', { category: 'marketing', source: 'instagram' }),
  expense('m2', 200_000, '2026-11-04', { category: 'marketing', source: 'instagram', status: 'pending' }),
]

describe('Mustaqil tekshiruv: o\'qituvchi maoshi (noyabr 2026, qo\'lda hisoblangan)', () => {
  const rows = payrollReport('2026-11', { teachers, groups, enrollments, transactions, courses, customers })
  const row = (id: string) => rows.find((r) => r.teacher.id === id)

  it('foizli (40%): kirim 650 000 + 500 000 + 400 000 = 1 550 000 → 620 000; to\'langan 1 000 000 → qolgan 0', () => {
    expect(row('tA')).toMatchObject({ revenue: 1_550_000, salary: 620_000, activeStudents: 2, paid: 1_000_000, remaining: 0 })
  })

  it('belgilangan: 3 000 000, sanasi bo\'yicha noyabrga yozilgan to\'lov hisoblanadi', () => {
    expect(row('tB')).toMatchObject({ revenue: 650_000, salary: 3_000_000, activeStudents: 1, paid: 3_000_000, remaining: 0 })
  })

  it('o\'quvchi boshiga: faol 2 ta (oy o\'rtasida qo\'shilgan + ikkinchi guruhdagi; pauzadagi va ketgan — yo\'q) × 150 000', () => {
    expect(row('tC')).toMatchObject({ revenue: 300_000, salary: 300_000, activeStudents: 2, paid: 0, remaining: 300_000 })
  })

  it('jami', () => {
    expect(payrollTotals(rows)).toEqual({ revenue: 2_500_000, salary: 3_920_000, paid: 4_000_000, remaining: 300_000 })
  })
})

describe('Mustaqil tekshiruv: manba samaradorligi va KPI (noyabr 2026)', () => {
  const period = customPeriod('2026-11-01', '2026-11-30')
  if (!period) throw new Error('period')
  const rows = sourcePerformance(customers, transactions, ['instagram', 'telegram'], period)

  it('Instagram: 3 lid, 1 to\'lagan (33,3%), chiqim 600 000 → CPL 200 000; kirim 1 350 000 → ROI 125%', () => {
    const ig = rows.find((r) => r.source === 'instagram')
    expect(ig).toMatchObject({ leads: 3, paid: 1, spend: 600_000, cpl: 200_000, revenue: 1_350_000, roi: 125 })
    expect(ig?.conversion).toBeCloseTo(33.333, 2)
  })

  it('Telegram: chiqim yo\'q — CPL va ROI "—" (nolga bo\'linmaydi)', () => {
    expect(rows.find((r) => r.source === 'telegram')).toMatchObject({ leads: 1, paid: 1, conversion: 100, spend: 0, cpl: null, revenue: 0, roi: null })
  })

  it('jami qatori yig\'indilardan: 4 lid, 2 to\'lagan, CPL 150 000, ROI 125%', () => {
    expect(totalPerformance(rows)).toMatchObject({ leads: 4, paid: 2, conversion: 50, spend: 600_000, cpl: 150_000, revenue: 1_350_000, roi: 125 })
  })

  it('bosh sahifa: tushum 2 500 000 (oktyabr 650 000 → +284,6%), 4 yangi lid (oktyabr 1 → +300%), konversiya 50%', () => {
    const kpi = overviewKpis(customers, transactions, 'month', new Date('2026-11-30T12:00:00'))
    expect(kpi.revenue.value).toBe(2_500_000)
    expect(kpi.revenue.change).toBeCloseTo(((2_500_000 - 650_000) / 650_000) * 100, 6)
    expect(kpi.newLeads).toEqual({ value: 4, change: 300 })
    expect(kpi.conversion.value).toBe(50)
  })
})
