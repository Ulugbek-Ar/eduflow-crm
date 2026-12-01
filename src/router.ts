// Oddiy marshrutlash (kutubxonasiz): / — landing, /app — boshqaruv paneli, /privacy va /terms — huquqiy sahifalar.
// Sayt pastki papkada joylashsa (GitHub Pages: /eduflow-crm/) — BASE_URL hisobga olinadi
export type Route = 'landing' | 'app' | 'privacy' | 'terms' | 'owner' | 'parent' | 'verify' | 'notFound'

const ROUTES: Record<Exclude<Route, 'landing'>, string> = { app: 'app', privacy: 'privacy', terms: 'terms', owner: 'owner', parent: 'parent', verify: 'verify', notFound: '404' }

function base(): string {
  const value = import.meta.env.BASE_URL || '/'
  return value.endsWith('/') ? value : `${value}/`
}

export function routeFromPath(pathname: string, prefix = base()): Route {
  if (`${pathname}/` === prefix) return 'landing'
  const path = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname.replace(/^\/+/, '')
  const first = path.split('/')[0]?.toLowerCase() ?? ''
  if (first === '' || first === 'index.html') return 'landing'
  if (first === 'app') return 'app'
  if (first === 'privacy') return 'privacy'
  if (first === 'terms') return 'terms'
  if (first === 'owner') return 'owner'
  // Ota-onalar kabineti (maxfiy havola: /parent?t=...)
  if (first === 'parent') return 'parent'
  // Sertifikatni tekshirish (/verify?c=KOD)
  if (first === 'verify') return 'verify'
  // QA-15: noma'lum manzil — "Sahifa topilmadi" (landing emas)
  return 'notFound'
}

export function currentRoute(): Route {
  return routeFromPath(window.location.pathname)
}

// Ichki havolalar: base bilan (masalan, /eduflow-crm/app)
export function routeHref(route: Route, query = ''): string {
  const path = route === 'landing' ? '' : ROUTES[route]
  return `${base()}${path}${query}`
}
