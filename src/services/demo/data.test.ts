import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, DEMO_CONTACTS } from '../../constants/mockData'
import { setDictionary } from '../../i18n'
import { attributeIncome } from '../../utils/attribution'
import { createMockData } from './data'

describe('Demo va yangi markaz kontaktlari (QA-05)', () => {
  it('yangi markaz standart sozlamalarida telefon va manzil bo\'sh', () => {
    expect(DEFAULT_SETTINGS.phone).toBe('')
    expect(DEFAULT_SETTINGS.address).toBe('')
  })

  it('demo markazda namunaviy telefon va manzil saqlanadi', () => {
    const { settings } = createMockData()
    expect(settings.phone).toBe(DEMO_CONTACTS.phone)
    expect(settings.address).toBe(DEMO_CONTACTS.address)
  })
})

describe('Rus tilidagi demo markaz', () => {
  it('kurslar, guruhlar, xonalar, filiallar va izohlar ruscha; to\'lovlar avvalgidek guruhlarga bog\'lanadi', () => {
    const now = new Date('2026-11-20T09:00:00')
    const uz = createMockData(now)
    setDictionary('ru', {})
    try {
      const ru = createMockData(now)
      expect(ru.settings.orgName).toBe('Демо-центр')
      expect(ru.groups.map((g) => g.name)).toContain('IELTS — вечерняя')
      expect(ru.groups.map((g) => g.room)).toContain('101 каб.')
      expect(ru.branches.map((b) => b.name)).toEqual(['Филиал Чиланзар', 'Филиал Юнусабад'])
      expect(ru.courses[0].name).toBe('Английский язык (IELTS)')
      const text = JSON.stringify([ru.groups, ru.courses, ru.branches, ru.transactions.map((t) => t.note), ru.customers.map((c) => [c.course, c.note]), ru.lessonExceptions])
      for (const word of ['xona', 'filiali', 'kechki', 'noyabr', 'ijarasi', 'to\'lov', 'Maosh', 'tili']) expect(text).not.toContain(word)
      // Kurs nomi bo'yicha bog'lash buzilmagan
      const ctx = (d: typeof uz) => ({ enrollments: d.enrollments, groups: d.groups, courses: d.courses, customers: d.customers })
      const link = (d: typeof uz) => d.transactions.map((t) => attributeIncome(t, ctx(d))?.id ?? null)
      expect(link(ru)).toEqual(link(uz))
    } finally {
      setDictionary('uz', null)
    }
  })
})
