// Landing statistikasi (ixtiyoriy): VITE_YANDEX_METRIKA_ID berilsa — Yandex Metrika (tashriflar, "ariza" maqsadi).
// Faqat landing'da: ilova ichida (markaz ma'lumoti bor sahifalarda) hisoblagich yo'q. Skript inline emas (CSP)
const ID = Number((import.meta.env.VITE_YANDEX_METRIKA_ID ?? '').trim()) || 0

type Ym = ((id: number, method: string, ...args: unknown[]) => void) & { a?: unknown[][]; l?: number }

declare global {
  interface Window {
    ym?: Ym
  }
}

export const analyticsEnabled = () => ID > 0

export function initAnalytics(): void {
  if (!ID || typeof window === 'undefined' || window.ym) return
  const ym: Ym = (...args) => {
    ym.a = ym.a ?? []
    ym.a.push(args)
  }
  ym.l = Date.now()
  window.ym = ym
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://mc.yandex.ru/metrika/tag.js'
  document.head.append(script)
  ym(ID, 'init', { clickmap: false, trackLinks: true, accurateTrackBounce: true, webvisor: false })
}

// Maqsad: "apply" — ariza to'ldirildi, "demo" — demo ochildi
export function trackGoal(goal: 'apply' | 'demo'): void {
  if (ID && typeof window !== 'undefined') window.ym?.(ID, 'reachGoal', goal)
}
