// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { routeFromPath } from '../router'
import { ParentPage, ParentReportView } from './ParentPage'
import type { ParentResponse } from './ParentPage'

afterEach(() => cleanup())

const data: ParentResponse = {
  center: { name: 'Bilim Plus', phone: '+998 71 200 00 00', address: 'Toshkent' },
  report: {
    name: 'Aziza Karimova',
    debt: 650_000,
    advance: 0,
    link: 'https://checkout.paycom.uz/abc',
    currency: 'UZS',
    groups: [{ name: 'IELTS — kechki', days: ['mon', 'wed'], startTime: '18:00', endTime: '19:30', room: '101' }],
    attendance: { present: 8, absent: 1, rate: 88.9, recent: [{ date: '2026-11-25', status: 'absent', group: 'IELTS — kechki' }] },
    grades: [{ title: 'Mock test 2', date: '2026-11-20', score: 7.5, maxScore: 9, group: 'IELTS — kechki' }],
    debtParts: [{ label: 'IELTS — kechki', debt: 650_000, months: ['noyabr'] }],
  },
}

describe('Ota-onalar kabineti', () => {
  it('/parent — alohida sahifa', () => {
    expect(routeFromPath('/parent', '/')).toBe('parent')
  })

  it('qarz (onlayn to\'lash tugmasi bilan), davomat, baholar va jadval', () => {
    render(<ParentReportView data={data} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Aziza Karimova')
    expect(screen.getByText('Qarz: 650 000 so\'m')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Onlayn to\'lash' }).getAttribute('href')).toBe('https://checkout.paycom.uz/abc')
    expect(screen.getByText(/Keldi: 8 · Kelmadi: 1 · 89%/)).toBeTruthy()
    expect(screen.getByText('7.5/9')).toBeTruthy()
    expect(screen.getByText(/Du, Cho 18:00–19:30, 101/)).toBeTruthy()
    expect(screen.getByText('Markaz: +998 71 200 00 00 · Toshkent')).toBeTruthy()
  })

  it('bulut sozlanmagan yoki token noto\'g\'ri — "Havola noto\'g\'ri"', async () => {
    window.history.replaceState(null, '', '/parent?t=xato')
    render(<ParentPage />)
    expect(await screen.findByText('Havola noto\'g\'ri yoki eskirgan')).toBeTruthy()
  })
})
