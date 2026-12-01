# O'zgarishlar tarixi

Format: [Keep a Changelog](https://keepachangelog.com/) ruhida, versiyalar — [SemVer](https://semver.org/).

## [1.3.4] — 2026-12-01 · ma'lumot sxemasi v13

### Qo'shildi

- **Sertifikatlar ro'yxati va bekor qilish**: o'quvchi kartasida (bulut, `customers.edit`) "Berilgan sertifikatlar" —
  kod, kurs, sana; xato berilganini "Bekor qilish" (tekshiruv sahifasida "bekor qilingan"). RPC `list_certificates`.
- **Hujjatlar**: markaz xodimlari uchun qo'llanma (`docs/qollanma.md`), texnik bo'lmagan egasi uchun ishga tushirish
  yo'riqnomasi (`docs/ishga-tushirish-oddiy.md`), sotuv materiallari (`docs/sotuv/`: reklama matnlari, tijorat taklifi,
  pilot sinov ro'yxati). Baholar va uy vazifalari skrinshotlari (`npm run screenshots`).

### Tuzatildi

- Ota-ona havolasi va sertifikatni bekor qilish oynasida ikkala tugma ham "Bekor qilish" ("Отмена") edi — endi
  tasdiqlash tugmasi aniq: "Havolani bekor qilish" / "Sertifikatni bekor qilish".
- CI: Playwright brauzerini o'rnatish (apt) vaqtincha ishlamasa 3 marta qayta uriniladi.
- DEPLOY.md: Edge Function'lar ro'yxati (`parent`, `billing-payme`); joriy ish branch'i "o'chirish mumkin" ro'yxatidan olindi.
- Ruscha foydalanuvchi qo'llanmasi (`docs/qollanma-ru.md`).

### Xavfsizlik

- RLS testlari endi Supabase'ning standart huquqlarini takrorlaydi (yangi funksiya va jadval `anon`ga ham beriladi) va
  tekshiradi: kirmagan foydalanuvchi faqat ruxsat etilgan funksiyani (`verify_certificate`) chaqira oladi, barcha
  jadvallarda RLS yoqilgan. Yangi funksiya `anon`dan yopilmasa — CI qizil.

## [1.3.3] — 2026-12-01 · ma'lumot sxemasi v13

### Qo'shildi

- **Obunani Payme orqali avtomatik to'lash**: Sozlamalar → Tarif → "Payme orqali to'lash" (`VITE_BILLING_PAYME_MERCHANT`).
  Platforma kassasi — Edge Function `billing-payme` (kalit faqat serverda: `BILLING_PAYME_KEY`). Narx serverda hisoblanadi,
  summa buyurtmadagiga aynan teng bo'lishi shart; to'lov bajarilsa tarif va muddat o'zi yangilanadi, qaytarilsa qisqaradi.
- **Push-bildirishnomalar**: onlayn to'lov (Payme/Click) tushganda administrator, menejer va kassirning telefoni yoki
  kompyuteriga xabar (ilova yopiq bo'lsa ham). Web Push kutubxonasiz (RFC 8291 + VAPID, WebCrypto); kalitlar —
  `node scripts/vapid-keys.mjs`. Sozlamalar → Profil → "Shu qurilmaga bildirishnomalar".
- **Sertifikatni tekshirish**: bulutda chop etilgan sertifikatda 10 belgili kod va havola; `/verify?c=<kod>` — istalgan
  kishi kirishsiz tekshiradi (haqiqiy / bekor qilingan).
- **Botda uy vazifalari**: "📝 Vazifalar" / `/vazifa`.
- **Landing, Yordam, README**: ota-onalar kabineti, uy vazifalari, sertifikat va obuna to'lovi haqida.

### Server

- `20261201000000_certificates.sql`, `20261201000001_billing_payme.sql`, `20261201000002_push.sql`.
- Edge Function'lar: `billing-payme` (yangi), `payme`, `click`, `telegram` — qayta joylash.

## [1.3.2] — 2026-12-01 · ma'lumot sxemasi v13

### Qo'shildi

- **Ota-onalar veb-kabineti** (`/parent?t=…`): o'quvchi kartasida "Kabinet havolasi" — ota-ona brauzerda (Telegram'siz)
  farzandining qarzi (onlayn to'lash tugmasi bilan), davomati, baholari, uy vazifalari va jadvalini ko'radi. Kirishsiz,
  faqat ko'rish; yangi havola eskisini bekor qiladi. Edge Function `parent`, jadval `parent_links`.
- **Uy vazifalari**: guruh kartasi → "Uy vazifalari" (nomi, matni, muddati, kim bajardi). O'qituvchi o'z guruhida.
- **Sertifikat**: o'quvchi kartasida har guruh bo'yicha kursni tamomlaganlik sertifikati (A4 albom, davomat va o'rtacha baho
  bilan).
- **Obunani to'lash**: Sozlamalar → Tarif — rekvizitlar (`VITE_BILLING_DETAILS`) va "To'lov qildim" so'rovi (muddati
  tugagan bo'lsa ham). Sotuvchi panelida "Obuna to'lovlari": tasdiqlansa tarif va muddat o'zi yangilanadi.
- **Xatolarni kuzatish**: bulutda xodim brauzerida yuz bergan xato sotuvchi panelidagi "Xatolar"da (30 kun).
- **Bulutli rejim internetsiz ochiladi**: oxirgi holat shu brauzerda (xodim bo'yicha, 14 kun); chiqishda o'chiriladi.
- **Amallar jurnali (bulut)**: davomat, bekor qilingan darslar, imtihon va baholar ham yoziladi.
- **Landing statistikasi** (ixtiyoriy): `VITE_YANDEX_METRIKA_ID` — Yandex Metrika, "ariza" maqsadi; ilova ichida ishlamaydi.

### Tezlik

- Demo markaz ma'lumoti alohida oqimda (Web Worker) yaratiladi; bo'limlar kodi bittadan, brauzer bo'sh paytda oldindan
  yuklanadi. `/app?demo=1` (telefon): Lighthouse unumdorligi 76 → 85, TBT ~550 → ~280 ms.

### Tuzatildi

- Oy boshida (joriy oyda hali dars o'tmagan) guruh davomati bo'sh oy bilan ochilardi — endi o'tgan oy.
- Testlar oyning 1–9-kunlari yiqilardi (qarz to'lov muddatiga bog'liq) — sana qat'iy belgilandi.

### Server (`supabase db push`, so'ng `supabase functions deploy parent cron telegram`)

- `20261130000004_audit_events.sql`, `20261130000005_errors_billing.sql`, `20261130000006_parent_links.sql`,
  `20261130000007_homework.sql`.

## [1.3.1] — 2026-11-30 · ma'lumot sxemasi v13

### Qo'shildi

- **Baho qo'yilganda ota-onaga xabar** (Telegram bot): «Mock test 2» — 7.5/9 (guruh). Yangi yoki o'zgargan ball navbatga
  tushadi; yuborishdan oldin ball hali o'shami — tekshiriladi. Sozlamalar → Telegram bot → "Baho qo'yilganda".
  Migratsiya `20261130000003_grade_alerts.sql`.
- **Baholar eksporti**: guruh kartasi → Baholar → CSV yoki Excel (o'quvchi × imtihon, o'rtacha foiz); jurnalga yoziladi.
- **iPhone'ga o'rnatish yo'riqnomasi**: Safari'da profil menyusida "Ilovani o'rnatish" — Ulashish → Bosh ekranga qo'shish.
- **Landing va Yordam**: imtihon va baholar, internetsiz ishlash va avtomatik zaxira; yangi savollar ("Internet uzilsa
  nima bo'ladi?", "Ilovani telefonga qanday o'rnataman?", "Imtihon va baholarni qayerda yuritaman?").

### Tuzatildi

- **Bulut: imtihonlarda optimistik qulf.** Ikki xodim bir imtihonni bir vaqtda o'zgartirsa, keyingisi oldingisining
  ustidan yozmaydi — serverdagi holat yuklanadi.
- **Bosh sahifa: "Bugungi darslar" kartasi kech paydo bo'lib grafiklarni siljitardi** (telefonda CLS 0,25). Endi u
  sahifa bilan birga chiziladi, CLS 0 bo'ldi.
- Landing'da davomat holatlari eskicha edi ("kechikdi, sababli") — endi "keldi yoki kelmadi".

## [1.3.0] — 2026-11-30 · ma'lumot sxemasi v13

### Qo'shildi

- **Imtihonlar va baholar.** Guruh kartasida "Baholar" bo'limi bor:
  - imtihon qo'shish (nomi, sanasi, eng yuqori balli, masalan IELTS uchun 9);
  - har o'quvchiga ball qo'yish (vergul ham bo'ladi, bo'sh qoldirilsa baho olib tashlanadi);
  - o'quvchi va guruh o'rtachasi foizda.
  O'qituvchi faqat o'z guruhida baho qo'yadi; serverda ham shu RLS qoidasi, ball esa 0 … maksimum oralig'ida tekshiriladi.
  O'quvchi kartasida guruh bo'yicha o'rtacha baho ko'rinadi. Ota-onalar botida "📊 Baholar" tugmasi (`/baholar`)
  oxirgi 5 ta bahoni ko'rsatadi. Demo markazda namunaviy imtihonlar bor. Ma'lumot sxemasi v13 (`apex:exams`);
  v12 zaxiralari ochiladi (imtihonlarsiz).
- **Realtime.** Bulutda boshqa xodim kiritgan o'zgarish darhol ko'rinadi (avval 1,5 daqiqada). Yuborilmagan o'z
  o'zgarishingiz ustidan yozilmaydi.
- **Kunlik avtomatik zaxira.** Server har kecha nusxa oladi (7 kun saqlanadi, ma'lumot o'zgarmagan kuni yozilmaydi).
  Administrator uni Sozlamalar → Ma'lumotlar'da JSON zaxira sifatida yuklab oladi.
- **PWA.** Ilovani telefon yoki kompyuterga o'rnatish mumkin ("Ilovani o'rnatish"). Ilova kodi keshlanadi va
  internetsiz ham ochiladi. Yangi versiya chiqsa — "Yangilash" tasmasi.
- **Chiqishda ogohlantirish.** Serverga yetmagan o'zgarishlar bo'lsa, chiqishdan oldin so'raladi. Chiqqach
  brauzerdagi nusxa o'chiriladi (umumiy kompyuterda qolmaydi).
- **Rus tilida demo markaz.** Kurslar, guruhlar, xonalar, filiallar va izohlar ruscha.
- **Lokal rejim sig'imi.** To'lovlar ham ixcham saqlanadi (~3 barobar kam joy): bir yillik tarixli ~350 o'quvchi
  sig'adi (1.2.5 da ~250, undan oldin ~100).

### Server (`supabase db push`)

- `20261130000000_realtime.sql`: jadvallar `supabase_realtime` publikatsiyasida.
- `20261130000001_daily_backups.sql`: `org_backups`, `create_daily_backups()` (pg_cron), `list_backups()`,
  `backup_data()`.
- `20261130000002_exams.sql`: `exams` jadvali va RLS.
- Edge Function'larni qayta joylash kerak: `telegram`, `cron`.

## [1.2.5] — 2026-11-29 · ma'lumot sxemasi v12

### Qo'shildi

- **Bulut: internetsiz kiritilgan o'zgarishlar yo'qolmaydi.** Serverga yetib bormagan o'zgarish (faqat farqi) brauzerga
  yoziladi (`apex:cloud-outbox:<markaz>:<xodim>`, 14 kungacha). Sahifa yopilsa yoki yangilansa ham keyingi kirishda
  serverdagi yangi holat ustiga qo'yiladi va yuboriladi. Boshqa xodim shu orada o'zgartirgan yozuv ustidan yozilmaydi
  (optimistik qulf), u o'chirgan yozuv qayta tiklanmaydi.
- **Ota-onalar boti**: "To'lov qabul qilindi" xabarida qolgan qarz ("Qolgan qarz: …" yoki "Qarz yo'q ✅"). "💳 Qarz"
  javobida qarz guruhlar va to'lanmagan oylar bo'yicha ajratiladi ("• IELTS — kechki: 1 300 000 so'm (oktabr, noyabr)").
- **Rus tili**: Maxfiylik siyosati va Foydalanish shartlarining to'liq ruscha matni. Ruscha landing'da ruscha interfeys
  skrinshotlari (`public/landing/ru`, `npm run screenshots -- --lang ru`).
- **Lokal rejim sig'imi**: davomat brauzerda ixcham formatda (~6 barobar kam joy). Bir yillik tarixli
  ~250 o'quvchi sig'adi (avval ~100). Eski `apex:attendance` kaliti o'qiladi, birlashtiriladi va ixcham kalitga
  (`apex:attendance-c`) ko'chiriladi; zaxira (JSON) formati o'zgarmagan. Brauzer xotirasi 80% dan oshsa, ochilganda
  ogohlantiriladi.
- **Moliya raqamlari mustaqil tekshirildi**: maosh (foiz, belgilangan, o'quvchi boshiga), CPL, ROI, konversiya va
  bosh sahifa KPI — qo'lda hisoblangan misolda (`src/utils/financeAudit.test.ts`). Farq topilmadi.

### Tuzatildi

- Rus interfeysida grafikdagi oylar (Июн, Июл…) va qisqa summalar ("млн", "тыс.") o'zbekcha chiqardi.

## [1.2.4] — 2026-11-29 · ma'lumot sxemasi v12

QA audit (2026-11-18) topilmalari tuzatildi: `fix/qa-2026-11` (N-1, N-2, A-01…A-09, B-01…B-06, QA-04, 08, 09, 11…23)
va `claude/storage-errors-password-security-m483a6` (60–61-bosqichlar) bitta tarmoqda. Ikkala branch bir xil
topilmalarni parallel tuzatgan edi — `fix/qa-2026-11` dagi yechimlar asos qilindi, ikkinchisidan faqat unda yo'q
narsalar qo'shildi.

### Xavfsizlik

- **B-01 (to'ldiruvchi)** — `20261129000000_revoke_public_execute.sql`: hech bir funksiya kirmagan foydalanuvchi (anon)
  va PUBLIC uchun ochiq emas (avval faqat ro'yxatdagi funksiyalar yopilgan edi, qolganlari anon'ga ochiq qolardi);
  trigger funksiyalari to'g'ridan-to'g'ri chaqirilmaydi; keyingi funksiyalar avtomatik PUBLIC'ga ochilmaydi.
  RLS testi: anon `has_permission()` ni chaqira olmaydi.
- B-01…B-03, B-04 (optimistik qulf), N-1, N-2 — `fix/qa-2026-11` migratsiyalari (20261123000001…04).

### Qo'shildi va tuzatildi (2026-11-29)

- **Ota-onalar boti (QA-13)**: to'lov havolasi xom URL emas — xabar ostida "💳 To'lash" tugmasi (bir nechta
  farzand bo'lsa — har biriga ismi bilan); "📞 Markaz" tugmasi va `/aloqa` — markaz telefoni va manzili.
- **Landing**: Supabase ulanmagan asosiy saytda pullik tarif kartalari sotuvchiga arizaga olib boradi — mijoz
  brauzerdagi sinovni bulutli hisob deb o'ylamasin.
- **Telefonda bosh sahifa**: KPI 2×2 va ixcham — "Bugungi darslar" birinchi ekranda.

### Qo'shimcha

- Sahifa bo'lagini oldindan yuklash "Sahifa topilmadi" sahifasini ham taniydi.
- Testlar orasida sahifa manzilidagi bo'lim (`#finance`) tozalanadi (`src/test/setup.ts`).
- Qo'shimcha regressiya testlari: guruhga ko'chirishda bir oylik summa (A-01), disabled maydonli oynada Escape (A-03),
  RLS hujumlari (B-01 anon, B-02 kassir, B-03 filial menejeri).
- Testlar: 657 ta, e2e 25 ta, RLS_OK.

## [1.2.3] — 2026-11-18 · ma'lumot sxemasi v12

QA hisobotidagi (`docs/QA-PROMPT.md`) yuqori darajadagi 5 ta va o'rta darajadagi 4 ta kamchilik tuzatildi.

### Tuzatildi

- **QA-01. Telefon**: "8 93 111 22 33", "0931112233", "8-90-123-45-67" — to'g'ri `+998 93 111 22 33`; 9 dan uzun
  tushunarsiz raqam endi jim kesilmaydi (ko'rinadi va forma xato beradi). Excel importi ham shu qoida bilan.
- **QA-02. Qidiruv**: o'zbekcha apostrof turlari tenglashtirildi — "G'ulom", "Gʻulom", "G‘ulom" va "gulom" bir xil
  topiladi (mijozlar, Header qidiruvi, mijoz tanlash maydoni, moliya, guruhlar, o'qituvchilar, kurslar, jurnal).
- **QA-06. Mijoz tanlash**: telefon bo'shliqsiz yozilsa ham ("931112233", "+998931112233") topiladi.
- **QA-03. Kurs to'lovi** mijozsiz saqlanmaydi ("Mijoz" majburiy, xato matni bilan); "Boshqa kirim" — mijozsiz mumkin.
  Eski mijozsiz yozuvlarni (import, onlayn) tahrirlash avvalgidek.
- **QA-04. Huquqiy sahifalar**: tayyor saytda `[...]` ko'rinmaydi — rekvizit berilmasa neytral matn; build paytida
  `VITE_LEGAL_COMPANY`/`VITE_LEGAL_ADDRESS` berilmagani haqida ogohlantirish.
- **QA-05. Sozlash ustasi**: yangi markazda telefon va manzil bo'sh (namuna faqat placeholder va demo markazda) —
  namunaviy raqam eslatma, chek va botga tushmaydi.
- **QA-07. Ro'yxatdan o'tish**: barcha maydon xatolari birdaniga ko'rsatiladi (ism, login, parol, takror).
- **QA-09. O'qituvchi "Bugun"**: o'quvchilar soni faqat bugun haqiqatan o'qiyotganlar.
- **QA-10. Telefonda oynalar**: "Saqlash" va "Bekor qilish" pastda doim ko'rinadi (aylantirmasdan); iOS'da `100dvh`;
  summa maydonida "Masalan: 650 000".

## [1.2.2] — 2026-11-18 · ma'lumot sxemasi v12

### Tuzatildi

- **Tanishtiruv** (1/5 "Bo'limlar" ...) har odamga **bir marta** chiqadi: birinchi ko'rsatilgan zahoti belgilanadi
  (oxirigacha ko'rilmasa yoki sahifa yopilsa ham qayta chiqmaydi). Demo markazda ham — demo'ga har kirganda emas, shu
  brauzerda bir marta (belgi demo xotirasi bilan birga o'chmaydi). Qayta ko'rish: Yordam → "Tanishtiruvni ko'rish".

## [1.2.1] — 2026-11-18 · ma'lumot sxemasi v12

Ikki parallel yo'nalish birlashtirildi: **1.2.0** (49–54-bosqichlar — Payme/Click, SMS, Telegram bot, filiallar, brending) va
**bulut, xavfsizlik va qulaylik tuzatishlari** (55–57-bosqichlar). Tuzatishlar alohida branch'da 1.1.1–1.1.3 versiyalari va
commitlarda «49–51-bosqich» deb yozilgan edi, lekin `main` ga chiqmagan — raqamlar takrorlanmasligi uchun bu yerda 55–57.

### Birlashtirishda

- `update_staff` (Supabase): filiallar qoidasi (filialli administrator faqat o'z filiali xodimlarini boshqaradi, kamida bitta
  filialsiz administrator) **va** tuzatishlar (muddati tugaganda yopiq, holat tekshiruvi, bloklanganda seanslar bekor) —
  bitta funksiyada, `20261110000000_staff_limit_sessions.sql` (filiallar migratsiyasidan keyin).
- Bulutdan o'qish sahifalab (1000 qatordan ko'p) — filiallar jadvali ham; serverdan davriy yangilash filiallarni ham oladi;
  onlayn to'lovlarni olib kelish (har daqiqada) o'zgarishsiz qoldi.
- Edge Function'lar `@supabase/supabase-js` 2.118 da; ilovada 2.119.
- Ma'lumot sxemasi zanjiri: v1 … v11 → v12 (filiallar); 55–57-bosqichlar sxemani o'zgartirmagan.

### 57-bosqich — 2026-11-18 (oldin «1.1.3» deb belgilangan)

Foydalanuvchi so'rovi bo'yicha o'zgarishlar.

#### O'zgardi

- **Kassa balansi** (chap menyu, "Moliya va kassa" dagi "Umumiy balans", manfiy balans eslatmasi) — faqat administrator va
  kassirga ko'rinadi. Menejer, kuzatuvchi va o'qituvchi ko'rmaydi.
- **Oynalar** (yangi mijoz, to'lov va boshqalar) tashqariga bosilganda yopilmaydi — faqat X, "Bekor qilish" yoki Escape bilan.
  Kiritilgan ma'lumot tasodifan yo'qolmaydi.
- **Davomat**: faqat ikki holat — "Keldi" va "Kelmadi" ("Kechikdi" va "Sababli" olib tashlandi). Setkada ✓ / ✗,
  klaviatura: K — keldi, Y — kelmadi (P/A, 1/0 ham). Eski yozuvlar o'zgartirilmaydi: "Kechikdi" — Keldi,
  "Sababli" — Kelmadi deb ko'rsatiladi va foizda shunday hisoblanadi.
- **Header**: demo rejim tasmasidagi uzun sariq izoh o'rniga kichik "Demo" belgisi; tarif tasmasi bitta qisqa jumla va
  faqat bulutli rejimda (lokal rejimda tarif — Sozlamalar → Tarif'da).

### 56-bosqich — 2026-11-12 (oldin «1.1.2» deb belgilangan)

Butun loyihani qayta ko'rib chiqish natijasidagi tuzatishlar.

#### Tuzatildi

- **Telefon maydonlari**: Backspace bilan "+998" gacha o'chirilganda "+99" yana "+998 99" ga aylanib, maydonni
  tozalab bo'lmasdi (mijoz, sozlamalar, sozlash ustasi, o'qituvchi). O'qituvchi telefoni ixtiyoriy — faqat "+998"
  qolsa saqlanadi va bo'sh yoziladi.
- **Noyob id'lar** kriptografik tasodifiy (avval `Math.random` ning 5 belgisi — katta Excel importda ikki yozuv bir
  xil id olib, biri ikkinchisining ustidan yozilishi mumkin edi).
- **Bulut: katta o'chirishlar** (savatchani bo'shatish, bekor qilingan import, davomat) 150 tadan bo'laklab — id'lar
  URL'da ketadi, avval minglab yozuvda so'rov juda uzun bo'lib (414) muvaffaqiyatsiz tugardi. Davomat yozish ham bo'laklab.
- **Bulut: sozlamalar** ruxsat bo'lmaganda (muddat tugagan) "saqlandi" deb ko'rinmaydi — xato ko'rsatiladi.
- **Bulut: kirishda** profil bir marta o'qiladi (avval har yuklashda ikki marta); serverdan yangilashda bir xil ma'lumot
  uchun panel qayta chizilmaydi.
- **Excel import**: "zip-bomba" himoyasi — ochilgan hajm oqim davomida sanaladi (e'lon qilingan hajmga ishonilmaydi),
  64 MB dan oshsa to'xtatiladi; avval maxsus fayl tabni qotirib qo'yishi mumkin edi.

#### Qo'shildi

- **Huquqiy sahifalar rekvizitlari** muhit o'zgaruvchilaridan: `VITE_LEGAL_COMPANY`, `VITE_LEGAL_ADDRESS`,
  `VITE_LEGAL_DATA_LOCATION`, `VITE_LEGAL_PAYMENT`, `VITE_LEGAL_REFUND`, `VITE_LEGAL_SUPPORT_HOURS`; aloqa —
  `VITE_SUPPORT_*` dan. Kod o'zgartirmasdan `[qavs]` joylar to'ldiriladi (`DEPLOY.md`).
- **Tezroq ochilish**: sahifa bo'lagi (ilova, landing, huquqiy) va CSS `index.js` bilan parallel yuklanadi
  (`scripts/route-preload.ts`), rus tili tanlangan bo'lsa — lug'at ham. `/app` Lighthouse 94 → 96.

### 55-bosqich — 2026-11-10 (oldin «1.1.1» deb belgilangan)

Tuzatishlar: bulutli rejimda ma'lumot to'liqligi va internet uzilishi, tarif chegarasi, ma'lumotni tozalash.

#### Tuzatildi

- **Bulut: 1000 tadan ortiq yozuv.** Supabase bitta javobda ~1000 qator beradi — endi barcha jadvallar (to'lovlar,
  davomat, mijozlar ...) sahifalab to'liq o'qiladi. Avval 1000+ to'lovli markazda to'lagan o'quvchi "qarzdor" chiqardi.
- **Bulut: internet qaytganda** yuborilmay qolgan o'zgarishlar o'zi qayta yuboriladi (avval faqat keyingi o'zgarishda).
- **Bulut: boshqa xodimlar o'zgarishlari** oyna ochilganda, internet qaytganda va har 1,5 daqiqada serverdan olinadi;
  yuborilmagan o'z o'zgarishingiz ustidan yozilmaydi.
- **Bulut: ochilishda internet uzilsa** hisobdan chiqarib yuborilmaydi — "Serverga ulanib bo'lmadi" va "Qayta urinish",
  aloqa tiklansa o'zi ochiladi.
- **Tarif chegarasi serverda** (trigger): o'qituvchi kirishini menejerga aylantirib yoki bloklangan xodimni qayta yoqib
  chegaradan oshib bo'lmaydi. Muddati tugagan markaz xodimlar va sozlamalarni o'zgartira olmaydi.
- **Xodim bloklanganda yoki paroli tiklanganda** uning seanslari bekor qilinadi.
- **Muddat tugaganda** hisobot eksporti va JSON zaxira ochiq; "Tarif" va "Ma'lumotlar" bo'limlari ko'rinadi.
- **"Barcha ma'lumotni tozalash"** savatcha va migratsiyadan oldingi nusxani ham o'chiradi (mijozlar ma'lumoti
  brauzerda qolmaydi). Migratsiyadan oldingi nusxani alohida o'chirish tugmasi; nusxa saqlanmasa — ogohlantirish.
- Tarif muddati ochiq oynada ham har daqiqada qayta hisoblanadi.
- `@supabase/supabase-js` 2.118 ga yangilandi (`npm audit` — 0 zaiflik).

#### Migratsiya

- Supabase: `supabase/migrations/20261110000000_staff_limit_sessions.sql` — `supabase db push` bilan qo'llang,
  so'ng `supabase functions deploy staff`. Lokal ma'lumot o'zgarmaydi.

## [1.2.0] — 2026-11-09 · ma'lumot sxemasi v12 · 49–54-bosqichlar

Pul va aloqa avtomatlashtirildi: onlayn to'lov kassaga o'zi tushadi, eslatmalar SMS va ota-onalar boti orqali (har kuni
avtomatik ham), markaz bir nechta filialda ishlaydi.

### Qo'shildi

- **Payme va Click** (bulutli rejim): Merchant API (Payme JSON-RPC: CheckPerform/Create/Perform/Cancel/CheckTransaction/
  GetStatement, 12 soatlik muddat, tiyin, xato kodlari; ixtiyoriy fiskal `detail` — MXIK) va Click SHOP API (Prepare/
  Complete, MD5 imzo). Hisob — o'quvchi telefoni; to'lov kassaga "To'langan" kirim bo'lib yoziladi (guruh va oy bilan,
  Toshkent vaqti), bekor qilinsa — kirim ham bekor; ilova har daqiqada yangi onlayn to'lovlarni olib keladi va xabar beradi.
  Eslatma matniga o'quvchining shaxsiy to'lov havolasi (`{havola}`). Kalitlar faqat serverda (`integration_secrets`).
- **SMS (Eskiz.uz)**: ulash (login tekshiriladi, token 30 kun, avtomatik yangilanadi), eslatma oynasidan bitta yoki ko'p
  qarzdorga SMS (telefon serverda mijoz kartasidan), SMS jurnali (`sms_log`), sinov SMS, segmentlar soni.
- **Ota-onalar uchun Telegram bot**: markaz o'z botini ulaydi (BotFather tokeni, webhook `X-Telegram-Bot-Api-Secret-Token`
  bilan tekshiriladi). Ota-ona o'quvchi kartasidagi HMAC kodli havola yoki o'z telefon raqami (faqat o'z kontakti) bilan
  ulanadi; "dars qoldirildi" va "to'lov qabul qilindi" xabarlari (bazadagi triggerlar → `notification_outbox` → har 5
  daqiqada, xato belgini tuzatish uchun 2 daqiqa, bekor qilingan voqea yuborilmaydi); botda qarz (to'lov havolasi bilan),
  oxirgi 30 kun davomati, jadval; o'zbek/rus; `/stop`. Eslatma oynasida "Bot orqali ota-onaga".
- **Kunlik avtomatik eslatma** (`cron` Edge Function, pg_cron): qarzdorlarga ertalab — botga ulanganlarga bot orqali
  (bepul, ota-ona tilida), qolganlarga SMS; bir o'quvchiga N kunda bir marta (xodim yuborgan eslatmalar ham hisobga
  olinadi); qarz ilova bilan aynan bir xil hisoblanadi (`src/server/engine.ts` yig'masi, `npm run check:engine`).
- **Filiallar**: Sozlamalar → Filiallar (qo'shish, tahrirlash, arxivlash; birinchi filialga mavjud ma'lumotni biriktirish);
  Header'da filial tanlovi — ro'yxatlar, kassa balansi, hisobotlar, jadval va davomat shu filial bo'yicha; guruh, mijoz,
  xarajat va xodim formalarida filial; mijoz to'lovining filiali o'qish guruhidan; xona ziddiyati filial ichida; Tahlil →
  "Filiallar bo'yicha" (o'quvchi, guruh, kirim, xarajat, foyda). Xodimni bitta filialga cheklash — u faqat shu filial
  ma'lumotini ko'radi va yozadi (bulutda RLS bilan).
- Tariflar: Standart — 1 filial, Pro va sinov — cheksiz. Demo markaz ikki filialli (Pro).
- **Brend (sayt nomi va logosi) — har mijoz uchun**: kodga yozilmaydi, `VITE_BRAND_*` muhit o'zgaruvchilari bilan
  beriladi (nom, qisqa nom, tavsif, logo, favicon, iPhone belgisi, havola rasmi); yagona manba `src/constants/brand.ts` —
  sarlavhalar, landing, kirish ekrani, `index.html`, sahifalar sarlavhasi, fayl nomlari va matnlar shundan. Demo markaz
  nomi brenddan mustaqil ("Namuna markaz"). `tests/branding.test.ts` brend nomi kodga yozilib qolmasligini tekshiradi.
- `DEPLOY.md` §6–9: Payme/Click, Eskiz, Telegram bot, filiallar; pg_cron jadvallari.

### O'zgardi

- Avtomatik eslatma sozlamalari alohida kartaga ko'chdi (SMS va bot kanallari uchun umumiy).
- Mijoz kartasida "Ota-ona Telegram'i" bo'limi (bot ulangan bo'lsa): ulash havolasi, botdan uzish.
- `CopyField` umumiy UI komponenti.

### Migratsiya (v11 → v12)

- Lokal ma'lumot o'zgarmaydi (filialsiz ishlayveradi); zaxira formati — v12 (eski zaxiralar o'qiladi).
- Supabase: `20261108000000_online_payments.sql`, `20261108000001_sms.sql`, `20261108000002_telegram.sql`,
  `20261108000003_branches.sql` — `supabase db push`. Edge Function'lar: `payme`, `click`, `telegram`, `cron`
  (`--no-verify-jwt`), `integrations`, `staff`. Ilova filiallar migratsiyasidan oldin ham ishlaydi (filial qo'shilmaguncha).

## [1.1.0] — 2026-11-07 · ma'lumot sxemasi v11

O'quv jarayoni: guruhlar, dars jadvali, davomat, o'qituvchilar va maosh; qarz har bir o'qish bo'yicha; eslatmalar va import.

### Qo'shildi

- **Guruhlar**: kurs, o'qituvchi, xona, hafta kunlari va vaqt, sig'im; xona va o'qituvchi ziddiyatlari tekshiriladi.
  O'quvchini guruhga yozish (lid "To'lov qildi"ga o'tadi), boshqa guruhga ko'chirish, pauza, tugatish, chegirma va
  individual narx. Guruh kartasi: o'quvchilar, oylik davomat setkasi, shu oy to'lovlari.
- **Dars jadvali**: haftalik setka (kunlar yoki xonalar bo'yicha), kurs ranglari, ziddiyat va bekor qilingan darslar,
  filtrlar, A4 (albom) chop etish, telefonda kunlar bo'yicha ro'yxat.
- **Davomat**: Keldi / Kechikdi / Kelmadi / Sababli, "Hammasi keldi", klaviatura bilan setka, oy bo'yicha foiz,
  CSV/Excel eksport; belgilanmagan dars va ketma-ket 3 darsga kelmaganlar haqida bildirishnoma.
- **O'qituvchi roli**: faqat o'z guruhlari ("Bugun", "Guruhlarim", "Mening jadvalim", "Davomat"); o'quvchi telefoni va
  moliya yopiq. O'qituvchi kirishlari tarifdagi xodimlar soniga kirmaydi; davomatni tahrirlash oralig'i sozlanadi.
- **O'qituvchilar va maosh**: belgilangan summa, tushumdan foiz yoki har o'quvchi uchun; oy bo'yicha hisob, kassadan
  to'lash (`teacherId`, `period`), eksport.
- **To'lov formasi**: o'quvchi tanlangach guruh va "Qaysi oy uchun" tanlanadi, summa shu oy oxirigacha qoldiq bilan
  to'ldiriladi; chekda guruh va oy.
- **To'lov eslatmalari**: qarzdorlar ro'yxatida "Eslatma" (shablon — o'zbek/rus, nusxa, Telegram, SMS, qo'ng'iroq),
  bir nechtasiga bitta nusxa, "Oxirgi eslatma: N kun oldin". Shablon va to'lov muddati — Sozlamalar → O'quv jarayoni.
- **Mijoz kartasi**: guruh bo'yicha qarz/avans va oxirgi 12 oy jadvali (kutilgan, to'langan, balans).
- **Excel/CSV'dan import**: .csv (UTF-8 / Windows-1251), .xlsx va .xls-shablon, 5 MB va 5000 qatorgacha, kutubxonasiz
  parser; o'zbek/rus/ingliz sarlavhalari, oldindan ko'rish, telefon normallashtirish, fayl ichidagi va bazadagi
  takrorlar (o'tkazib yuborish yoki yangilash), "kurs yaratish" taklifi, o'tkazilganlar CSV'si, jurnalga bitta yozuv va
  "Importni bekor qilish".
- **Demo**: davrga moslashgan deterministik demo (12–24 oylik tarix, 45–60 o'quvchi, 6–8 guruh, 4 o'qituvchi, davomat);
  har kuni "Shu oy" KPI'lari va trendlar to'la.
- `scripts/screenshots.mjs` — README (`docs/*.jpg`) va landing (`public/landing/*.webp|*.jpg`) rasmlari bitta buyruq bilan.
- GitHub Pages: deep link'lar (`/app`, `/privacy`, ...), 404.html, sitemap; `DEPLOY.md` — ishga tushirish runbook'i.
- Landing: "Ariza qoldirish" oynasi va sotuvchi kontaktlari; yangi imkoniyatlar va skrinshotlar.

### O'zgardi

- **Qarz hisobi** har bir o'qish (enrollment) bo'yicha: o'qish boshidan, to'lov muddati (oyning N-sanasi, birinchi oy —
  boshlangan kun), pauza va tugash sanasi, birinchi oy ulushi (ixtiyoriy) hisobga olinadi; ortiqcha to'lov avans bo'lib
  keyingi oylarga o'tadi. Guruhga yozilmagan mijozlar — avvalgidek joriy oy bo'yicha.
- Kirim guruhga yagona qoida bilan bog'lanadi (`enrollmentId`, bo'lmasa to'lov sanasidagi faol o'qish) — qarz va maosh uchun.
- "Faol mijozlar" KPI — guruhlarda o'qiyotganlar.
- Tariflar: bajarilmagan "Bir nechta filial uchun alohida markaz" da'vosi olib tashlandi; har bir da'vo ishlaydigan
  funksiyaga mos.
- Bulutli sinxronlash katta o'zgarishlarni (import) 500 talik bo'laklarda yuboradi.
- Oyna (modal): fokus yo'qolganda ham Escape va Tab eng ustidagi oynaga tegishli.

### Migratsiya (v10 → v11)

- Ko'chishdan oldin ma'lumotning avtomatik nusxasi olinadi (`apex:backup-pre-v11`, Sozlamalar → Ma'lumotlar'dan yuklab olinadi).
- "To'lov qildi" mijozlar kurs bo'yicha "{Kurs} — 1-guruh"ga yoziladi (o'qish boshlanishi — `paidAt`); guruh vaqti, xonasi
  va o'qituvchisini keyin tahrirlang. Eski to'lovlar o'zgartirilmaydi.
- Supabase: `supabase/migrations/20261107000000_teacher_role.sql` va `20261107000001_groups_attendance.sql` (o'qituvchi
  roli, guruhlar, o'qishlar, davomat, RLS, `has_permission()` yangilangan). `supabase db push` bilan qo'llang.

## [1.0.0] — 2026-11-07 · ma'lumot sxemasi v10

Birinchi reliz: lidlar voronkasi (jadval va Kanban), moliya va kassa, chek, qarzdorlar (joriy oy), kurslar, tahlil va
hisobotlar (CSV/Excel), xodimlar va rollar, amallar jurnali, savatcha, sozlash ustasi, o'zbek va rus tillari, yorug' va
qorong'i mavzu, lokal va bulutli (Supabase) rejim, landing va sotuvchi paneli.
