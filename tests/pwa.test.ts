import { describe, expect, it } from 'vitest'
import { manifestSource, serviceWorkerSource } from '../scripts/pwa.ts'

describe('PWA: manifest va service worker', () => {
  it('manifest: /app dan ochiladi, alohida oyna, belgilar; pastki papkada (GitHub Pages) yo\'llar base bilan', () => {
    const options = { name: 'EduFlow CRM', shortName: 'EduFlow', description: 'CRM', themeColor: '#4f46e5', backgroundColor: '#ffffff' }
    const root = JSON.parse(manifestSource('/', options))
    expect(root).toMatchObject({ name: 'EduFlow CRM', start_url: '/app', scope: '/', display: 'standalone' })
    expect(root.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true)
    const pages = JSON.parse(manifestSource('/eduflow-crm/', options))
    expect(pages.start_url).toBe('/eduflow-crm/app')
    expect(pages.icons[0].src).toBe('/eduflow-crm/pwa-192.png')
  })

  it('service worker: kod keshlanadi, tashqi so\'rovlar (Supabase) va POST keshlanmaydi', () => {
    const sw = serviceWorkerSource('/eduflow-crm/', 'abc', ['assets/index-1.js'])
    expect(sw).toContain('const PRECACHE = ["/eduflow-crm/assets/index-1.js"]')
    expect(sw).toContain('eduflow-abc')
    expect(sw).toContain("if (request.method !== 'GET') return")
    expect(sw).toContain('if (!sameOrigin(url)) return')
    // Sintaksis to'g'ri (brauzerda yiqilmaydi)
    expect(() => new Function(sw)).not.toThrow()
  })
})
