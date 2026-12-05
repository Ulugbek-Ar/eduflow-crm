# Ishga tushirish — oddiy yo'riqnoma (texnik bo'lmagan egasi uchun)

To'liq texnik runbook — [DEPLOY.md](../DEPLOY.md). Bu sahifa — **qaysi tartibda, qayerda, nima bosish** va qaysi
qadamni dasturchiga (yoki Claude'ga) topshirish mumkinligi.

**Umumiy vaqt:** asosiy qism ~1,5 soat · to'lov, SMS va bot — har biri yana ~30 daqiqa.

---

## Xarita

```
1. Supabase (baza)  ──►  2. Vercel (sayt)  ──►  3. Domen  ──►  4. Sotuvchi hisobi
                                                     │
                       ixtiyoriy: 5. Payme/Click · 6. Telegram bot · 7. SMS · 8. Push
```

---

## 1. Supabase — baza va server (30 daqiqa)

| # | Qayerda | Nima qilasiz |
| --- | --- | --- |
| 1.1 | supabase.com → **Sign up** | GitHub hisobingiz bilan kiring |
| 1.2 | **New project** | Nom: `eduflow-crm`, Region: **Frankfurt**, kuchli DB parol (parolni yozib qo'ying!) |
| 1.3 | **Project Settings → API** | `Project URL` va `anon public` kalitni nusxalang — 2-qadamda kerak |
| 1.4 | **Database → Extensions** | `pg_cron` ni yoqing (savatcha tozalash, kunlik zaxira); SMS va bot eslatmalari kerak bo'lsa — `pg_net` ham |
| 1.5 | — | **Migratsiya va funksiyalarni joylash** — buyruqlar DEPLOY.md §1 da. Bu texnik qism: dasturchiga yoki Claude'ga topshiring (pastdagi "Claude'ga nima beriladi" ga qarang) |
| 1.6 | **Authentication → URL Configuration** | Site URL: `https://<domeningiz>/app` |

> ⚠️ `service_role` kalitini **hech kimga bermang** va hech qayerga yozmang — u faqat Supabase ichida qoladi.

**Tayyor belgisi:** Table Editor'da `organizations`, `customers`, `groups` jadvallari ko'rinadi.

---

## 2. Vercel — sayt (15 daqiqa)

| # | Qayerda | Nima qilasiz |
| --- | --- | --- |
| 2.1 | vercel.com → **Sign up** (GitHub bilan) | — |
| 2.2 | **Add New → Project** | `eduflow-crm` repozitoriyasini tanlang → **Import** |
| 2.3 | **Settings → Environment Variables** | `VITE_SUPABASE_URL` = 1.3 dagi URL; `VITE_SUPABASE_ANON_KEY` = 1.3 dagi `anon` kalit; `VITE_SUPPORT_TELEGRAM` = `@sizning_telegram`; `VITE_SUPPORT_PHONE` = telefoningiz |
| 2.4 | **Settings → Environment Variables** | Yuridik ma'lumot: `VITE_LEGAL_COMPANY` (MChJ/YaTT nomi va STIR), `VITE_LEGAL_ADDRESS`, `VITE_LEGAL_DATA_LOCATION` |
| 2.5 | **Deployments → Redeploy** | O'zgaruvchilar faqat qayta joylashdan keyin ishlaydi |

**Tayyor belgisi:** `https://<loyiha>.vercel.app` — landing ochiladi, `/app` da "Ro'yxatdan o'tish" bor.

---

## 3. Domen (15 daqiqa + DNS kutish 1–24 soat)

| # | Qayerda | Nima qilasiz |
| --- | --- | --- |
| 3.1 | ahost.uz / webname.uz / namecheap.com | Domen sotib oling (masalan, `eduflow.uz`) |
| 3.2 | Vercel → **Settings → Domains** | Domenni qo'shing — Vercel DNS yozuvlarini ko'rsatadi |
| 3.3 | Domen sotuvchisining DNS paneli | `A @ 76.76.21.21` va `CNAME www cname.vercel-dns.com` (Vercel ko'rsatgani ustun) |
| 3.4 | Vercel → Environment Variables | `VITE_SITE_URL` = `https://eduflow.uz` → Redeploy |
| 3.5 | Supabase → Authentication → URL Configuration | Site URL'ni yangi domenga almashtiring |

---

## 4. Sotuvchi (sizning) hisobingiz (5 daqiqa)

1. `https://<domen>/app` da o'zingiz ro'yxatdan o'ting.
2. Supabase → **SQL Editor** → DEPLOY.md §3 dagi bitta qatorni o'z emailingiz bilan ishga tushiring.
3. `https://<domen>/owner` — barcha markazlar, tariflar, obuna to'lovlari va xatolar shu yerda.

---

## 5–8. Ixtiyoriy ulanishlar

| # | Nima | Siz qilasiz | Keyin |
| --- | --- | --- | --- |
| 5 | **Payme / Click** (markaz o'quvchilardan to'lov oladi) | Markaz o'zi merchant kabinet ochadi, kalitni **Sozlamalar → Integratsiyalar** ga kiritadi | Endpoint manzillari — DEPLOY.md §6 |
| 5b | **Obuna to'lovi** (markazlar sizga to'laydi) | O'zingizning Payme kassangizni oching | Kalit — Supabase secrets `BILLING_PAYME_KEY`; Vercel'da `VITE_BILLING_PAYME_MERCHANT` |
| 6 | **Telegram bot** | Markaz @BotFather'da bot yaratadi → token'ni **Sozlamalar → Telegram bot** ga kiritadi | DEPLOY.md §8 |
| 7 | **SMS (Eskiz.uz)** | Markaz eskiz.uz'da hisob ochadi → **Sozlamalar → SMS** | DEPLOY.md §7 |
| 8 | **Push-bildirishnoma** | — | `node scripts/vapid-keys.mjs` → kalitlar DEPLOY.md "Push" bo'limi bo'yicha |

---

## Claude'ga (yoki dasturchiga) nima beriladi

Maxfiy kalitlarni **chatga yozmang**. Claude xavfsiz forma ochadi yoki buyruqni o'zingiz terminalda ishlatasiz.

| Kerak | Nima uchun | Qanday beriladi |
| --- | --- | --- |
| Supabase loyiha ID (`abcd1234…`, URL'dagi) | Migratsiya va funksiyalarni joylash | Chatga yozsa bo'ladi (maxfiy emas) |
| Supabase access token | CLI orqali joylash | Xavfsiz forma orqali (chatga emas) |
| Vercel loyihasi nomi | Sozlamalarni tekshirish | Chatga yozsa bo'ladi |
| Payme/Click kalitlari | To'lovni ulash | Faqat Supabase secrets'ga yoki ilova sozlamasiga, o'zingiz |

---

## Oxirgi tekshiruv (sotuvdan oldin)

- [ ] Landing ochiladi, telefonda ham chiroyli
- [ ] Ro'yxatdan o'tish → markaz yaratildi → o'quvchi qo'shildi → boshqa telefonda ko'rinadi
- [ ] `/privacy` va `/terms` da `[qavs]` qolmagan
- [ ] `/owner` ishlaydi
- [ ] Sinov to'lovi (Payme test rejimi) kassaga tushdi
- [ ] [Sinov ro'yxati](sotuv/sinov-royxati.md) bo'yicha birinchi markaz bilan pilot boshlandi
