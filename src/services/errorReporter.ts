// Xatolarni kuzatish: brauzerda yuz bergan xato (React render xatosi, ushlanmagan istisno yoki promise) sotuvchiga
// yetib boradi. Bulutli rejimda — Supabase (report_client_error, sotuvchi panelida "Xatolar"); lokal rejimda — hech
// qayerga (faqat konsol). Bir sahifa ochilishida ko'pi bilan 10 ta, bir xil xabar — bir marta
export interface ErrorReport {
  message: string
  stack: string
  url: string
  userAgent: string
  version: string
}

type Sink = (report: ErrorReport) => Promise<void>

const MAX_PER_PAGE = 10
let sink: Sink | null = null
let sent = 0
const seen = new Set<string>()
let installed = false

export function setErrorSink(next: Sink | null): void {
  sink = next
}

// Shaxsiy ma'lumot yubormaslik: manzildagi so'rov parametrlari va #hash olib tashlanadi
const cleanUrl = (href: string) => href.replace(/[?#].*$/, '')

export function reportError(error: unknown): void {
  const err = error instanceof Error ? error : new Error(typeof error === 'string' ? error : JSON.stringify(error))
  const message = `${err.name}: ${err.message}`.slice(0, 500)
  // Tarmoq uzilishi — xato emas (ilova o'zi qayta urinadi)
  if (/Failed to fetch|NetworkError|Load failed|ChunkLoadError|Loading chunk/i.test(message)) return
  if (!sink || sent >= MAX_PER_PAGE || seen.has(message)) return
  seen.add(message)
  sent++
  const report: ErrorReport = {
    message,
    stack: (err.stack ?? '').slice(0, 4000),
    url: typeof location === 'undefined' ? '' : cleanUrl(location.href).slice(0, 300),
    userAgent: typeof navigator === 'undefined' ? '' : navigator.userAgent.slice(0, 300),
    version: import.meta.env.VITE_APP_VERSION ?? '',
  }
  sink(report).catch(() => undefined)
}

export function installErrorReporter(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('error', (event) => reportError(event.error ?? event.message))
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason))
}

// Testlar uchun
export function resetErrorReporter(): void {
  sent = 0
  seen.clear()
  sink = null
}
