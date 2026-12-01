// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { generateDemo } from './demo/generator'
import { decodeAttendance, encodeAttendance, isCompactAttendance } from './attendanceCodec'
import { encodeTable } from './tableCodec'
import { createEmptyData, LEGACY_ATTENDANCE_KEY, loadData, saveAll, setItem, STORAGE_KEYS, STORAGE_LIMIT_BYTES } from './storage.service'
import type { AttendanceRecord } from '../types/attendance.types'

afterEach(() => localStorage.clear())

const NOW = new Date('2026-11-20T09:00:00')

describe('Davomat ixcham saqlanadi (brauzer xotirasi ~5 MB)', () => {
  it('kodlash — yo\'qotishsiz: qaytarilgan yozuvlar aynan bir xil, joy kamida 5 barobar kam', () => {
    const { attendance } = generateDemo(NOW)
    const withNote: AttendanceRecord = { ...attendance[0], id: 'n1', customerId: 'cx', note: 'Kasal', status: 'excused' }
    const records = [...attendance, withNote]
    const encoded = encodeAttendance(records)
    expect(isCompactAttendance(encoded)).toBe(true)
    if (!isCompactAttendance(encoded)) return
    const byId = (list: readonly unknown[]) => [...list].sort((a, b) => String((a as AttendanceRecord).id).localeCompare(String((b as AttendanceRecord).id)))
    expect(byId(decodeAttendance(JSON.parse(JSON.stringify(encoded))))).toEqual(byId(records))
    expect(JSON.stringify(records).length / JSON.stringify(encoded).length).toBeGreaterThan(5)
  })

  it('kutilmagan yozuv bo\'lsa — siqilmaydi (hech narsa yo\'qolmaydi)', () => {
    const odd = [{ id: 'x', groupId: 'g', customerId: 'c', date: '2026-11-01', status: 'present', updatedAt: 'u', extra: 1 }]
    expect(encodeAttendance(odd)).toEqual(odd)
  })

  it('eski kalitdagi davomat o\'qiladi, yangisi bilan birlashadi va ixcham kalitga ko\'chadi', () => {
    const data = { ...createEmptyData(), ...generateDemo(NOW) }
    saveAll(data)
    const stored = localStorage.getItem(STORAGE_KEYS.attendance) ?? ''
    expect(stored.startsWith('{"$att":1')).toBe(true)
    // Eski versiya (rollback) o'z kalitiga yozgan yangi belgi
    const legacyMark: AttendanceRecord = { id: 'old1', groupId: 'g1', customerId: 'c1', date: '2026-11-19', status: 'present', updatedAt: '2026-11-19T20:00:00.000Z' }
    localStorage.setItem(LEGACY_ATTENDANCE_KEY, JSON.stringify([legacyMark]))
    const { data: loaded } = loadData()
    expect(loaded.attendance).toHaveLength(data.attendance.length + 1)
    expect(loaded.attendance).toContainEqual(legacyMark)
    setItem(STORAGE_KEYS.attendance, loaded.attendance)
    expect(localStorage.getItem(LEGACY_ATTENDANCE_KEY)).toBeNull()
  })

  it('sig\'im: 350 o\'quvchi bir yillik tarix bilan (12 to\'lov, 144 dars) brauzer xotirasiga sig\'adi', () => {
    // Bir yozuvning o'rtacha hajmi demo markazdan; bir o'quvchiga yiliga 12 to'lov va 144 dars (haftasiga 3)
    const data = generateDemo(NOW)
    const avg = (list: readonly unknown[]) => JSON.stringify(list).length / list.length
    const attendance = JSON.stringify(encodeAttendance(data.attendance)).length / data.attendance.length
    const payment = JSON.stringify(encodeTable(data.transactions)).length / data.transactions.length
    const perStudent = avg(data.customers) + avg(data.enrollments) + 12 * payment + 144 * attendance
    const legacyPerStudent = avg(data.customers) + avg(data.enrollments) + 12 * avg(data.transactions) + 144 * avg(data.attendance)
    // Brauzer satrni UTF-16 da saqlaydi (belgi ~2 bayt)
    expect(350 * perStudent * 2).toBeLessThan(STORAGE_LIMIT_BYTES * 0.8)
    // Avvalgi format bilan sig'mas edi
    expect(350 * legacyPerStudent * 2).toBeGreaterThan(STORAGE_LIMIT_BYTES)
  })
})
