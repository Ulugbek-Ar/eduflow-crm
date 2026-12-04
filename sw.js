// Avtomatik yaratilgan (scripts/pwa.ts) — qo'lda o'zgartirmang
const BASE = "/eduflow-crm/"
const CACHE = "eduflow-7d1025a859ee"
const PRECACHE = ["/eduflow-crm/assets/AdminPanel-DdX5zWko.js","/eduflow-crm/assets/AnalyticsPanel-Bke2IOB9.js","/eduflow-crm/assets/App-C-eigBlk.css","/eduflow-crm/assets/App-Dj--5L9i.js","/eduflow-crm/assets/ApplyModal-DSdFspQH.js","/eduflow-crm/assets/AttendancePanel-CPVurLom.js","/eduflow-crm/assets/AutoRemindSettings-CBLZ715A.js","/eduflow-crm/assets/BranchSelect-DT1Zf8uA.js","/eduflow-crm/assets/BrandMark-0gwmKm5f.js","/eduflow-crm/assets/Capacity-Kp8Tg7nt.js","/eduflow-crm/assets/CertificateList-OeVlKy0l.js","/eduflow-crm/assets/CloudAuthProvider-BpaVP67a.js","/eduflow-crm/assets/Combobox-Bed9o92Z.js","/eduflow-crm/assets/CopyField-sdghgW1K.js","/eduflow-crm/assets/CourseFormModal-QfBsuv6q.js","/eduflow-crm/assets/CoursesPanel-DKmHu70j.js","/eduflow-crm/assets/CustomerDetail-DYEoIWsf.js","/eduflow-crm/assets/CustomerFormModal-BhZ8dMHm.js","/eduflow-crm/assets/DraftNotice-CODy5Ztw.js","/eduflow-crm/assets/GroupDetail-CMGMbzXZ.css","/eduflow-crm/assets/GroupDetail-Cc0G1bc3.js","/eduflow-crm/assets/GroupFormModal-CpFj4by7.js","/eduflow-crm/assets/GroupsPanel-Ahv-vYRo.js","/eduflow-crm/assets/HelpPanel-C435rp2B.js","/eduflow-crm/assets/ImportDialog-BW67_25y.css","/eduflow-crm/assets/ImportDialog-QV9w5I9F.js","/eduflow-crm/assets/Input-Dt-e3uzU.js","/eduflow-crm/assets/IntegrationsSettings-CejyHT46.js","/eduflow-crm/assets/LandingPage-Bkj3lt19.js","/eduflow-crm/assets/LanguageSwitch-jRcuNUvR.js","/eduflow-crm/assets/LegalPage-DKs4IT3z.js","/eduflow-crm/assets/LessonMarking-CizyK4Bz.js","/eduflow-crm/assets/NotFoundPage-P-hl1DL_.js","/eduflow-crm/assets/OwnerConsole-ByPDYhik.js","/eduflow-crm/assets/ParentBot-XBNxGv0d.js","/eduflow-crm/assets/ParentLink-Ddfn5mKP.js","/eduflow-crm/assets/ParentPage-Ct7vW_qz.js","/eduflow-crm/assets/PrintDocument-CsJaVuzR.js","/eduflow-crm/assets/ProductTour-D-vgWYkZ.js","/eduflow-crm/assets/ReceiptModal-CTa9wVA6.js","/eduflow-crm/assets/SchedulePanel-BYFfRbBS.js","/eduflow-crm/assets/SchedulePanel-D8QFYgeY.css","/eduflow-crm/assets/SettingsPanel-BmZ3kCNv.js","/eduflow-crm/assets/SmsSettings-D8GCIu74.js","/eduflow-crm/assets/StaffFormModal-CB79qpCu.js","/eduflow-crm/assets/TeacherFormModal-BzavyDID.js","/eduflow-crm/assets/TeachersPanel-CMA6JO6O.js","/eduflow-crm/assets/TeachersPanel-DvuWJnJr.css","/eduflow-crm/assets/TelegramSettings-C9M4za91.js","/eduflow-crm/assets/Toast-fxast6s-.js","/eduflow-crm/assets/TransactionFormModal-SNRcGk6J.js","/eduflow-crm/assets/TransactionTable-CfFIVGY1.js","/eduflow-crm/assets/VerifyPage-BBukkN_c.js","/eduflow-crm/assets/analytics-BoXZ5woh.js","/eduflow-crm/assets/analytics-C9AJ8HrA.js","/eduflow-crm/assets/apply-R7csnd7b.js","/eduflow-crm/assets/attribution-sgk9YGrB.js","/eduflow-crm/assets/audit.service-TYvE2tte.js","/eduflow-crm/assets/branches-CIq8t7yN.js","/eduflow-crm/assets/config-Kom8nLuY.js","/eduflow-crm/assets/cx-yx9ijdkv.js","/eduflow-crm/assets/data-CMcbSTl-.js","/eduflow-crm/assets/exams-C_RSu1uR.js","/eduflow-crm/assets/format-CaS488le.js","/eduflow-crm/assets/glossary-_td8XC4m.js","/eduflow-crm/assets/groupForm-CFZfx80J.js","/eduflow-crm/assets/groups-BS-0mXG7.js","/eduflow-crm/assets/groups-BzaXsXKs.js","/eduflow-crm/assets/groups-DSKShMT9.css","/eduflow-crm/assets/index-NzxMgYnI.js","/eduflow-crm/assets/index-bTCpzLtX.css","/eduflow-crm/assets/integrations-DQCLCf7n.js","/eduflow-crm/assets/landing-CNmg1S28.js","/eduflow-crm/assets/landing-r8-Ue6Xl.css","/eduflow-crm/assets/list-Br8Xu8hv.js","/eduflow-crm/assets/navigation-BtbF_V2x.js","/eduflow-crm/assets/paymentLinks-D77QQM9C.js","/eduflow-crm/assets/payroll-BbYkqK5h.js","/eduflow-crm/assets/phone-DD5iHCf9.js","/eduflow-crm/assets/plans-CC1WiW2W.js","/eduflow-crm/assets/reminders-D0la3NvM.js","/eduflow-crm/assets/ru-832b3z8H.js","/eduflow-crm/assets/searchText-DxbNQMvb.js","/eduflow-crm/assets/subscription.service-BbVV-cfH.js","/eduflow-crm/assets/supabase-DToDj08e.js","/eduflow-crm/assets/support-BoFZWK8n.js","/eduflow-crm/assets/useAuth-AtIzpxqx.js","/eduflow-crm/assets/useCloudOrg-Du4aUbpb.js","/eduflow-crm/assets/useMediaQuery-DGiLcDCP.js","/eduflow-crm/assets/worker-DBzOnHFp.js","/eduflow-crm/favicon.svg","/eduflow-crm/apple-touch-icon.png","/eduflow-crm/pwa-192.png","/eduflow-crm/pwa-512.png","/eduflow-crm/theme-init.js"]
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
