import { describe, expect, it } from 'vitest'
import { needsIosInstallHint } from './pwa'

const nav = (userAgent: string, extra: Partial<Navigator> = {}) => ({ userAgent, platform: '', maxTouchPoints: 0, ...extra }) as Navigator

describe('PWA: iPhone uchun o\'rnatish yo\'riqnomasi', () => {
  it('iPhone va iPad Safari — ko\'rsatiladi; bosh ekrandan ochilgan bo\'lsa — yo\'q', () => {
    expect(needsIosInstallHint(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)'), false)).toBe(true)
    // iPadOS o'zini Mac deb ko'rsatadi — sensorli ekran bo'yicha aniqlanadi
    expect(needsIosInstallHint(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', { platform: 'MacIntel', maxTouchPoints: 5 }), false)).toBe(true)
    expect(needsIosInstallHint(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)'), true)).toBe(false)
    expect(needsIosInstallHint(nav('Mozilla/5.0 (iPhone)', { standalone: true } as Partial<Navigator>), false)).toBe(false)
  })

  it('Android va kompyuter — yo\'q (ularda brauzer o\'zi taklif qiladi)', () => {
    expect(needsIosInstallHint(nav('Mozilla/5.0 (Linux; Android 14; Pixel 7)'), false)).toBe(false)
    expect(needsIosInstallHint(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', { platform: 'MacIntel', maxTouchPoints: 0 }), false)).toBe(false)
  })
})
