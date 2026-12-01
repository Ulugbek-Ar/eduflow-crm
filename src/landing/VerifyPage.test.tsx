// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { routeFromPath } from '../router'
import { VerifiedView, VerifyPage } from './VerifyPage'

afterEach(() => cleanup())

describe('Sertifikatni tekshirish', () => {
  it('/verify — alohida sahifa', () => {
    expect(routeFromPath('/verify', '/')).toBe('verify')
  })

  it('haqiqiy va bekor qilingan sertifikat', () => {
    const cert = { organization_name: 'Bilim Plus', student_name: 'Aziza Karimova', course_name: 'IELTS', group_name: 'IELTS — kechki', start_date: '2026-03-01', end_date: '2026-11-30', issued_at: '2026-12-01T10:00:00Z', revoked: false }
    const { rerender } = render(<VerifiedView cert={cert} />)
    expect(screen.getByText('Sertifikat haqiqiy')).toBeTruthy()
    expect(screen.getByText('Aziza Karimova')).toBeTruthy()
    expect(screen.getByText('01.03.2026 — 30.11.2026')).toBeTruthy()
    rerender(<VerifiedView cert={{ ...cert, revoked: true }} />)
    expect(screen.getByText('Sertifikat bekor qilingan')).toBeTruthy()
  })

  it('bulut sozlanmagan yoki kod noto\'g\'ri — "topilmadi"', async () => {
    window.history.replaceState(null, '', '/verify?c=xato')
    render(<VerifyPage />)
    expect(await screen.findByText('Bunday sertifikat topilmadi. Kodni tekshiring.')).toBeTruthy()
  })
})
