// PWA: service worker'ni ro'yxatdan o'tkazish (faqat production build — scripts/pwa.ts yaratadi), yangi versiya
// tayyorligini va "Ilovani o'rnatish" imkoniyatini kuzatish. React'siz kichik holat — komponentlar useSyncExternalStore bilan
type Listener = () => void

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let waiting: ServiceWorker | null = null
let installEvent: InstallPromptEvent | null = null
const listeners = new Set<Listener>()
const emit = () => listeners.forEach((l) => l())

export function subscribePwa(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const updateReady = () => waiting !== null

// iPhone/iPad Safari "O'rnatish" oynasini bermaydi — foydalanuvchiga qo'lda yo'l ko'rsatiladi (Ulashish → Bosh ekranga
// qo'shish). Allaqachon o'rnatilgan (bosh ekrandan ochilgan) bo'lsa — ko'rsatilmaydi
export function needsIosInstallHint(nav: Navigator = navigator, standalone = typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches): boolean {
  const ios = /iphone|ipad|ipod/i.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
  const installed = standalone || (nav as Navigator & { standalone?: boolean }).standalone === true
  return ios && !installed
}
export const canInstall = () => installEvent !== null

// "Yangilash": kutayotgan yangi versiya darhol faollashadi, sahifa qayta yuklanadi
export function applyUpdate(): void {
  if (!waiting) return
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
  waiting.postMessage('SKIP_WAITING')
}

export async function promptInstall(): Promise<boolean> {
  const event = installEvent
  if (!event) return false
  installEvent = null
  emit()
  await event.prompt()
  return (await event.userChoice).outcome === 'accepted'
}

function track(registration: ServiceWorkerRegistration) {
  const check = () => {
    // Birinchi o'rnatish emas (sahifani allaqachon eski versiya boshqaryapti) — yangilanish
    if (registration.waiting && navigator.serviceWorker.controller) {
      waiting = registration.waiting
      emit()
    }
  }
  check()
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', check)
  })
}

export function registerPwa(): void {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installEvent = event as InstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    installEvent = null
    emit()
  })
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const base = import.meta.env.BASE_URL
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .then((registration) => {
        track(registration)
        // Uzoq ochiq turgan tab ham yangi versiyani bilsin (har 1 soatda)
        window.setInterval(() => registration.update().catch(() => undefined), 60 * 60 * 1000)
      })
      .catch(() => {
        // Service worker bo'lmasa ham ilova odatdagidek ishlaydi
      })
  })
}
