// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../../constants/mockData'
import { Certificate } from './Certificate'

describe('Sertifikat', () => {
  it('o\'quvchi, kurs, muddat, davomat va baho; natija bo\'lmasa — ko\'rsatilmaydi', () => {
    const settings = { ...DEFAULT_SETTINGS, orgName: 'Bilim Plus' }
    const data = { studentName: 'Aziza Karimova', courseName: 'Ingliz tili (IELTS)', groupName: 'IELTS — kechki', startDate: '2026-03-01', endDate: '2026-11-30', attendance: 92.4, grade: 81.6, teacherName: 'Nodira Saidova', number: '2026-E1', issuedAt: '2026-11-30T10:00:00.000Z' }
    const { rerender } = render(<Certificate data={data} settings={settings} />)
    expect(screen.getByText('Aziza Karimova')).toBeTruthy()
    expect(screen.getByText(/«Ingliz tili \(IELTS\)» kursini \(IELTS — kechki\) muvaffaqiyatli tamomlaganligini tasdiqlaydi/)).toBeTruthy()
    expect(screen.getByText('01.03.2026 — 30.11.2026')).toBeTruthy()
    expect(screen.getByText('92%')).toBeTruthy()
    expect(screen.getByText('82%')).toBeTruthy()
    expect(screen.getByText('O\'qituvchi: Nodira Saidova')).toBeTruthy()
    rerender(<Certificate data={{ ...data, attendance: null, grade: null }} settings={settings} />)
    expect(screen.queryByText('O\'rtacha baho')).toBeNull()
  })
})
