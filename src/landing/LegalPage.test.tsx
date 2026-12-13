// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  window.history.replaceState(null, '', '/')
})

async function renderLegal(path: string) {
  window.history.replaceState(null, '', path)
  vi.resetModules()
  const { LegalPage } = await import('./LegalPage')
  return render(<LegalPage />)
}

describe('Huquqiy sahifalar rekvizitlari', () => {
  it('muhit o\'zgaruvchilari berilsa — [qavs] o\'rniga haqiqiy ma\'lumot', async () => {
    vi.stubEnv('VITE_LEGAL_COMPANY', '«Bilim» MChJ, STIR 123456789')
    vi.stubEnv('VITE_LEGAL_PAYMENT', 'Click, Payme')
    vi.stubEnv('VITE_SUPPORT_EMAIL', 'info@bilim.uz')
    await renderLegal('/terms')
    expect(screen.getAllByText(/«Bilim» MChJ, STIR 123456789/).length).toBeGreaterThan(0)
    expect(screen.getByText('Click, Payme')).toBeTruthy()
    expect(screen.getAllByText(/info@bilim\.uz/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/\[Kompaniya nomi/)).toBeNull()
  })

  it('QA-04: kompaniya va manzil berilsa — "namuna" ogohlantirishi ko\'rinmaydi; berilmasa — ko\'rinadi', async () => {
    vi.stubEnv('VITE_LEGAL_COMPANY', '«Bilim» MChJ, STIR 123456789')
    vi.stubEnv('VITE_LEGAL_ADDRESS', 'Toshkent, Chilonzor 9')
    await renderLegal('/privacy')
    expect(screen.queryByText(/Bu hujjat namuna/)).toBeNull()
  })

  it('berilmasa — joy [qavs]da ko\'rinadi', async () => {
    await renderLegal('/privacy')
    expect(screen.getByText('[Kompaniya nomi, STIR, manzil]')).toBeTruthy()
  })
})

describe('Tayyor saytda [qavs] ko\'rinmaydi (QA-04)', () => {
  it('rekvizitlar berilmasa production build\'da neytral matn, [ belgisi yo\'q', async () => {
    vi.stubEnv('PROD', true)
    vi.stubEnv('DEV', false)
    for (const path of ['/privacy', '/terms']) {
      const view = await renderLegal(path)
      expect(view.container.textContent).not.toContain('[')
      expect(view.container.textContent).toContain('Bu hujjat namuna.')
      expect(view.container.textContent).not.toContain('kvadrat qavs')
      view.unmount()
    }
  })
})

describe('Rus tilidagi huquqiy sahifalar', () => {
  it('til rus bo\'lsa — matn ruscha, "namuna" bo\'lmagan to\'liq hujjat', async () => {
    window.history.replaceState(null, '', '/privacy')
    vi.resetModules()
    const i18n = await import('../i18n')
    i18n.setDictionary('ru', {})
    const { LegalPage } = await import('./LegalPage')
    const view = render(<LegalPage />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Политика конфиденциальности')
    expect(view.container.querySelector('main')?.getAttribute('lang')).toBe('ru')
    expect(view.container.textContent).not.toContain('по запросу.')
    view.unmount()
    window.history.replaceState(null, '', '/terms')
    render(<LegalPage />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Условия использования')
    i18n.setDictionary('uz', null)
  })
})
