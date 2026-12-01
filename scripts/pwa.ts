// PWA: telefonga/kompyuterga o'rnatiladigan ilova va internetsiz ochilish.
//   manifest.webmanifest — nom (brend), belgilar, /app dan ochiladi, alohida oynada (standalone)
//   sw.js — service worker: ilova kodi (JS/CSS) build paytida keshlanadi; sahifa — avval tarmoqdan, internet
//           bo'lmasa keshdagi nusxa. Lokal rejim butunlay internetsiz ishlaydi; bulutli rejim ochiladi va
//           o'zgarishlarni brauzerda saqlab turadi (data/cloudOutbox.ts). Supabase so'rovlari keshlanmaydi
// Faqat build'da (dev serverda service worker yo'q). Ro'yxatdan o'tkazish — src/pwa.ts
import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

export interface PwaOptions {
  name: string
  shortName: string
  description: string
  themeColor: string
  backgroundColor: string
}

// Build'dan keyin internetsiz ham kerak bo'ladigan fayllar (landing rasmlari — birinchi ko'rilganda keshlanadi)
const PRECACHE_PUBLIC = ['favicon.svg', 'apple-touch-icon.png', 'pwa-192.png', 'pwa-512.png', 'theme-init.js']

export function serviceWorkerSource(base: string, version: string, precache: readonly string[]): string {
  return `// ${'Avtomatik yaratilgan'} (scripts/pwa.ts) — qo'lda o'zgartirmang
const BASE = ${JSON.stringify(base)}
const CACHE = ${JSON.stringify(`eduflow-${version}`)}
const PRECACHE = ${JSON.stringify(precache.map((file) => base + file))}
const SHELL = BASE + 'index.html'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([SHELL, ...PRECACHE])))
})

// Yangi versiya: eski tablar yopilgach faollashadi (ochiq tabdagi eski kod o'z fayllarini yo'qotmasin).
// Ilova "Yangilash" tugmasi bosilsa — darhol (SKIP_WAITING)
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('eduflow-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

// Push-bildirishnoma (server: supabase/functions/_shared/push.ts): { title, body, url }
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const title = typeof data.title === 'string' ? data.title : 'EduFlow'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === 'string' ? data.body : '',
      icon: BASE + 'pwa-192.png',
      badge: BASE + 'pwa-192.png',
      data: { url: typeof data.url === 'string' ? data.url : BASE + 'app' },
    }),
  )
})

// Bosilganda: ochiq ilova oynasi bo'lsa — o'sha, bo'lmasa yangisi
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data && event.notification.data.url ? event.notification.data.url : BASE + 'app', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(self.location.origin + BASE))
      if (open) return open.navigate(target).then((c) => (c || open).focus())
      return self.clients.openWindow(target)
    }),
  )
})

const sameOrigin = (url) => url.origin === self.location.origin && url.pathname.startsWith(BASE)

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Supabase, Telegram va boshqa tashqi so'rovlar — keshsiz, to'g'ridan-to'g'ri
  if (!sameOrigin(url)) return
  if (request.mode === 'navigate') {
    // Sahifa: avval tarmoq (yangi versiya), internet bo'lmasa — keshdagi ilova qobig'i (marshrut brauzerda aniqlanadi)
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(SHELL, copy))
          }
          return response
        })
        .catch(() => caches.match(SHELL, { ignoreVary: true }).then((cached) => cached || Response.error())),
    )
    return
  }
  // Kod, uslub, belgi va rasmlar: avval kesh (nomida xesh — o'zgarmaydi), yo'q bo'lsa tarmoqdan olib keshlanadi
  event.respondWith(
    // ignoreVary: modul skriptlari Origin sarlavhasi bilan so'raladi (server "Vary: Origin" yuborsa ham topilsin)
    caches.match(request, { ignoreVary: true }).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
`
}

export function manifestSource(base: string, options: PwaOptions): string {
  return JSON.stringify(
    {
      name: options.name,
      short_name: options.shortName,
      description: options.description,
      lang: 'uz',
      id: `${base}app`,
      start_url: `${base}app`,
      scope: base,
      display: 'standalone',
      orientation: 'any',
      theme_color: options.themeColor,
      background_color: options.backgroundColor,
      icons: [
        { src: `${base}pwa-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `${base}pwa-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: `${base}pwa-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  )
}

export function pwa(options: PwaOptions): Plugin {
  let base = '/'
  return {
    name: 'eduflow-pwa',
    apply: 'build',
    configResolved(config) {
      base = config.base.endsWith('/') ? config.base : `${config.base}/`
    },
    transformIndexHtml: {
      order: 'post',
      handler: (html: string) =>
        html.replace('</head>', `    <link rel="manifest" href="${base}manifest.webmanifest" />\n  </head>`),
    },
    generateBundle(_options, bundle) {
      // Barcha JS va CSS bo'laklari (sahifalar, demo generatori, Excel eksport) — internetsiz ham ochilsin
      const files = Object.keys(bundle)
        .filter((file) => /\.(js|css)$/.test(file) && !file.endsWith('.map'))
        .sort()
      const precache = [...files, ...PRECACHE_PUBLIC]
      const version = createHash('sha256').update(precache.join('\n')).digest('hex').slice(0, 12)
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifestSource(base, options) })
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: serviceWorkerSource(base, version, precache) })
    },
  }
}
