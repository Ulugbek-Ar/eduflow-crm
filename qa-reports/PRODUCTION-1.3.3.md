# EduFlow CRM v1.3.3 sotuvga tayyorlik auditi

**Baza** — `main` dagi `09c7ba06`. Sinovlar sun’iy markazlar bilan Chromium, PostgreSQL 16.16, GoTrue, PostgREST va Deno’da bajarildi. Production bazasiga murojaat qilinmadi.

**Qaror** — tekshirilgan CRM jarayonlari mahalliy muhitda o‘tdi. Tashqi to‘lov va xabar yetkazish xizmatlarini sotuvga tayyor deb tasdiqlash uchun provayder sinov hisoblari bilan qabul sinovi qolgan.

## Topilmalar

| Daraja | Holat | Ta’sir va dalil |
| --- | --- | --- |
| CRITICAL | Tekshirilgan doirada topilmadi | Qamrov va cheklovlar quyida berilgan. |
| HIGH | Tuzatildi | Onlayn to‘lov push-xabarida o‘quvchi ismi va summa boshqa filial kassiriga ham yuborilishi mumkin edi. Avval oluvchilar ro‘yxatiga ikkala filial kirgan. Endi oluvchilar kassadagi haqiqiy yozuvlarning filialiga qarab tanlanadi. Bir nechta filialga bo‘lingan yoki qismlari to‘liq topilmagan to‘lovning umumiy summasi faqat filial cheklovisiz xodimga yuboriladi. Deno’da to‘rtta regressiya ssenariysi o‘tdi. |
| HIGH | Tuzatildi | Arxivlangan o‘qituvchining tarixiy maoshi tushumsiz oy hisobotidan yo‘qolgan. Testda ikkita faol o‘quvchi uchun 300 000 so‘m qolishi kerak edi, avval hisobot bo‘sh chiqqan. Endi o‘sha oyda faol o‘quvchisi bo‘lgan o‘qituvchi hisobotga kiradi. |
| MEDIUM | Tuzatildi | Eski formatdagi, guruhga biriktirilmagan mijozlar bo‘yicha qarz ro‘yxati har bir mijoz uchun barcha tranzaksiyalarni qayta ko‘rgan. Kirimlar mijoz bo‘yicha bir marta guruhlandi. 100 mijozlik regressiya hisob natijasini va yozuvlarni o‘qish sonini tekshiradi. Brauzer va server bir xil mantiqdan foydalanishi uchun server moduli qayta yig‘ildi. |
| LOW | Tuzatildi | Sotuvchi paneli testida ikkinchi jadval yuklanganda umumiy jadval selektori ikkala jadvalni ham topgan. Endi test “Markazlar” bo‘limidagi jadvalni tanlaydi. Qatorlar, tarif va holat tekshiruvlari bajariladi. |

## Avvalgi QA hisobotlari

`qa-audit` tarmog‘idagi `qa-reports/REPORT.md` v1.2.2 bazasini, `FIX-REMAINING.md` esa oraliq holatni tasvirlaydi. Ular v1.3.3 changelogi, tegishli kod va bajarilgan regressiya testlari bilan solishtirildi. Misol uchun, QA-14 filial ustuni, QA-21 onlayn chekda provayder nomi, QA-23 sotuvchi paneli tarjimasi va B-06 eski qarzning to‘lov muddati uchun yechimlar bazada bor. Ular qayta yozilmadi. QA-04 bo‘yicha savdo tashkilotining rekvizitlarini kiritish hali egasiga bog‘liq.

## Sinov dalillari

| Yo‘nalish | Bajarilgan tekshiruv va natija |
| --- | --- |
| Asosiy tekshiruv | Node.js 22.23.5 bilan `npm run check` o‘tdi. TypeScript, lint, 116 fayldagi 723 Vitest testi, ishlab chiqarish uchun yig‘ish va server hisob modulini solishtirish muvaffaqiyatli. |
| Desktop va mobil | `PW_CHROMIUM_PATH=/usr/bin/chromium npm run e2e -- --workers=2` orqali 26 ssenariy o‘tdi, 8 tasi repodagi qurilma sharti bilan o‘tkazib yuborildi. Ro‘yxatdan o‘tish, mijoz, to‘lov va chek, guruh, davomat, qarzning yopilishi, CSV importi, o‘qituvchi huquqlari hamda PWA sinovlari qamrab olindi. |
| Sahifalar va konsol | `/`, `/app`, `/owner`, `/parent`, `/verify`, `/privacy`, `/terms`, `/404` va demo administratorining 11 bo‘limi ochildi. Ommaviy marshrutlar va vizual yurishda sahifa hamda brauzer konsoli xatolari qayd etilmadi. Ota-ona va sertifikat sahifalarida havolasiz boshlang‘ich holat ko‘rildi. Sertifikatni chiqarish va tekshirish RPC’lari SQL sinovida bajarildi. |
| Tugmalar va formalar | Desktop demo administratorining 11 bo‘limida asosiy kontent ichidagi 226 ta bo‘lim/tugma nomi juftligi bosildi. Jadval ko‘rinishi yoki filtr o‘zgargach topilmagan 36 ta tugma yangi brauzer kontekstida qayta tekshirildi. Bosish tekshiruvi har bir amalning oxirgi biznes natijasini tasdiqlamaydi. Forma yuborish va natijani tekshirish uchun yuqoridagi E2E ssenariylari ishlatildi. |
| Moliya | Qarz, avans, kutilayotgan to‘lov, guruh almashishi, davomat, foizli, belgilangan va o‘quvchi boshiga maosh hisoblari mavjud testlardan o‘tdi. E2E to‘lovdan keyin chekni ochish va qarzning yopilishini ham tekshirdi. |
| Supabase Auth va izolyatsiya | Mahalliy GoTrue’da ro‘yxatdan o‘tish, parol bilan kirish va sessiyani yangilash o‘tdi. GoTrue tokeni bilan PostgREST orqali markaz yaratildi, mijoz yozildi va ikkinchi sessiyada o‘qildi. Alohida PostgreSQL 16 bazasida repodagi barcha migratsiyalar va `supabase/tests/run-local.sh` bajarildi, natija `RLS_OK`. Ushbu SQL to‘plami auth kontekstini stub orqali beradi va tashkilotlar, rollar, filiallar, zaxira, billing hamda push obunalarini tekshiradi. |
| Edge va provayderlar | Sakkizta Edge Function `deno check` dan o‘tdi. Mahalliy HTTP so‘rovlari haqiqiy Deno handler, PostgREST va PostgreSQL orqali bajarildi. Payme uchun summani tekshirish, tranzaksiya yaratish, bajarish va holatini olish, Click uchun prepare va complete o‘tdi. Har birida bazada yakunlangan tranzaksiya va bitta kassa yozuvi tekshirildi. So‘rovlarni mahalliy test klienti yubordi. |
| Telegram, SMS, push | Bot javoblari, Eskiz tokenini yangilash va yuborish, xabar navbati, Web Push shifrlashi hamda obuna mantiqi avtomatik testlarda tekshirildi. Push oluvchilarini tekshirgan to‘rtta Deno testi PostgREST javoblarini modellashtiradi. Tashqi tarmoq orqali xabar yetkazilishi tasdiqlanmadi. |
| Offline va tiklash | Chromium tarmog‘i uzilganida forma orqali mijoz qo‘shildi. O‘zgarish brauzerning yuborish navbatida saqlandi. Aloqa tiklanib sahifa yangilangach, PostgreSQL’da aynan bitta yozuv topildi, navbat bo‘shadi. Baza nusxasi `pg_dump` bilan olindi va boshqa bo‘sh bazaga tiklandi. Mijozlar, tranzaksiyalar, davomat va obuna to‘lovi so‘rovlarining mazmuni solishtirildi. Ilovadagi JSON importini tasdiqlash va buzilgan faylni rad etish komponent testlarida o‘tdi. |
| Hajm va tezlik | 10 000 mijoz va 10 000 kirim bilan eski formatdagi qarz hisobining uch o‘lchov medianasi 1298,8 ms dan 49,8 ms ga tushdi. Har bir qarzning qiymati tekshirildi. Alohida Chromium sinovida CloudSync orqali 5000 mijoz va 5000 tranzaksiya PostgreSQL’ga 7,31 soniyada yozildi. To‘liq snapshot 8,77 soniyada yuklandi, ikkala ro‘yxat soni va mijoz ID’lari tekshirildi. Bu vaqtlar mahalliy test shlyuzini ham o‘z ichiga oladi. |
| Vizual regressiya | Asl commit va tuzatilgan nusxada 8 marshrut va 11 CRM bo‘limi 390×844 hamda 1440×900 o‘lchamlarda, light va dark rejimlarida solishtirildi. Vaqt mahkamlandi. 76 juft PNG kadrning piksel farqi nol. |

## O‘zgargan fayllar

| Daraja | Fayllar |
| --- | --- |
| HIGH | `supabase/functions/_shared/push.ts`, `payments.ts`, `supabase.ts`, `push_test.ts` (shu katalogda), `.github/workflows/ci.yml` — push oluvchilari va regressiyani CI’da bajarish. |
| HIGH | `src/utils/payroll.ts`, `src/utils/payroll.test.ts` — tarixiy maosh hisoboti. |
| MEDIUM | `src/utils/debts.ts`, `src/utils/debts.test.ts`, `supabase/functions/_shared/generated/engine.js` — qarz hisobi tezligi. |
| LOW | `src/owner/Owner.test.tsx` — testning jadval tanlovi. `qa-reports/PRODUCTION-1.3.3.md` — ushbu hisobot. |

## Ochiq masalalar

- **HIGH** — Payme va Click tashqi sandboxida to‘lov va bekor qilish, Telegram, Eskiz SMS va haqiqiy qurilmaga push yetkazilishi tekshirilmagan. Bu muhitda tegishli provayder test hisoblari ulanmagan.
- **MEDIUM** — Mahalliy ikkita sessiya va offline qayta yuborish tekshirildi. Supabase Realtime orqali ikkita qurilma o‘rtasida jonli hodisa tarqalishi, staging’dagi SMTP tasdiqlashi va haqiqiy iOS Safari tekshirilmagan.
- **MEDIUM** — Test yig‘ilishida `VITE_LEGAL_COMPANY` va `VITE_LEGAL_ADDRESS` berilmagani haqida ogohlantirish chiqdi. Ommaviy taklif va maxfiylik sahifalarini sotuv oldidan haqiqiy rekvizitlar bilan tekshirish kerak. Production sozlamalari bu auditda o‘qilmadi.
- **LOW** — Vizual taqqoslash belgilangan ekran holatlarini qamrab oladi. Barcha ichki modal, rol, til va qurilma kombinatsiyasiga to‘liq vizual yoki funksional qamrov da’vo qilinmaydi.

## 2026-12-04 — tashqi qabul sinovlariga tayyorgarlik

Tekshirilgan commit — `3161cbe`. Sinovlar alohida mahalliy muhitda bajarildi.

| Yo'nalish | Bu safar tekshirilgan natija | Tashqi qabul uchun qolgan ish |
| --- | --- | --- |
| Payme va Click | Payme test kaliti bilan yaratilgan kirim qarzni kamaytirmaydi. Takroriy Perform, bajarilgan Payme to'lovini bekor qilish, Click Complete takrori hamda tayyorlangan Click to'lovining bekor qilinishi testlardan o'tdi. PostgreSQL 16 migratsiyalari va SQL sinovlari `RLS_OK` bilan tugadi. | Har ikki provayderning sinov kabineti orqali staging endpointiga so'rov yuborish. Payme test kirimini solishtirish mezoni DEPLOY.md §6 da berilgan. |
| Telegram, Eskiz va push | Telegram, Eskiz va Web Push mantiqi hamda sozlama ekranlari tekshirildi. Filialga qarab push oluvchilarini tanlaydigan 4 ta Deno testi o'tdi. | Sinov abonenti va ikki filial kassirining qurilmalarida xabar yetib borishini tekshirish. |
| Realtime | Mahalliy PostgreSQL bazasida oldindan yaratilgan Supabase publikatsiyasiga migratsiyalar kutilgan 11 jadvalni qo'shdi. Ilovaning hodisalarni qayta ishlash testlari o'tdi. | Staging'da ikki qurilma bilan sahifani yangilamasdan mijoz tahriri ko'rinishini tekshirish. |
| Email | Supabase Auth (GoTrue v2.177.0), PostgreSQL 16 va Mailpit v1.24.2 bilan yangi hisob yaratildi. Mahalliy SMTP qutisiga bitta tasdiqlash xati keldi. Havola ochilgach hisob tasdiqlandi va parol bilan sessiya olindi. | Staging SMTP'dan sinovchi manziliga kelgan xat orqali CRM'ga kirish. |
| Huquqiy sahifalar | Oferta va maxfiylik sahifalari test qiymatlari bilan tekshirildi. Lokal build kompaniya va manzil berilmagani haqida ogohlantirdi. | Egasining tasdiqlangan nomi, STIR va manzilini sotuv saytida solishtirish. |
| Mobil | Chromium mobil loyihasidagi to'lov va chek jarayoni hamda pastki menyu testi o'tdi. Shu fayldagi desktop uchun belgilangan bitta test o'tkazib yuborildi. | Shu amallarni haqiqiy iPhone'dagi Safari'da bajarish. |

Ushbu yurishda tanlangan 11 fayldagi 74 ta Vitest testi o'tdi. Tashqi hisoblar,
haqiqiy rekvizitlar va iPhone bo'yicha tasdiq olinishi ochiq qolmoqda.

## 2026-12-05 — WebKit'da mobil ko'rinish

Linux'dagi WebKitGTK 2.54.3 brauzerida, 447 CSS piksel kenglikda, production build va loyihadagi CSP bilan lokal markaz ro'yxatdan o'tkazildi. Tanishtiruv yopilgach, mijoz yaratildi va unga 650 000 so'mlik to'lov yozildi. Chekda “Olti yuz ellik ming so'm” va qabul qilgan xodimning ismi tekshirildi. Chek va tezkor qo'shish oynasi yopildi. Pastki menyuda Asosiy, Mijozlar va Moliya tugmalari tegishli sahifani ochdi, gorizontal siljish kuzatilmadi. Haqiqiy iPhone Safari sinovi ochiq.

Birinchi kirishdagi tanishtiruv alohida yuklanadi. Playwright testi endi tegishli dialogni kutadi va uni yopgach davom etadi. Demo ichida rol almashganda tanishtiruv shu brauzer uchun allaqachon yopilgan bo'ladi. O'zgarishdan so'ng Chromium'da desktop va mobil uchun workflow, education, teacher va import to'plamlaridan 11 ta test o'tdi, 3 tasi qurilma shartiga ko'ra o'tkazib yuborildi.

## 2026-12-07 — Payme test to'lovi, HTTP'dan bazagacha

`c0df8c6` commitidagi Payme Edge Function'ga mahalliy klient JSON-RPC so'rovlarini yubordi. Funksiya so'rovlarni Deno, PostgREST 12.2.3 va loyiha migratsiyalari qo'llangan PostgreSQL 16 orqali bajardi. Sinov markazi, o'quvchi va test kaliti faqat ushbu yurish uchun yaratildi. Qarz har bosqichda bazadan o'qilgan qatorlar bilan CRM'ning server hisob modulida hisoblandi.

| Bosqich | Payme javobidagi holat | Bazadagi sinov kirimi | Kassa qoldig'i | O'quvchi qarzi |
| --- | --- | --- | --- | --- |
| To'lovdan oldin | — | 0 ta | 0 so'm | 650 000 so'm |
| 650 000 so'mlik Perform ikki marta | 2 | 1 ta, paid, is_test | 0 so'm | 650 000 so'm |
| Cancel ikki marta | -2 | O'sha 1 ta, cancelled, is_test | 0 so'm | 650 000 so'm |

CheckPerform to'lovga ruxsat berdi. Create takrorlanganda avvalgi javob qaytdi. CheckTransaction bajarish va bekor qilishdan keyingi holatlarni tasdiqladi. GetStatement bitta yakuniy tranzaksiyani qaytardi. Bu yurish mahalliy klient bilan bajarildi. Payme kabinetidan staging endpointiga yuboriladigan tashqi qabul sinovi ochiq.

## 2026-12-07 — Click to'lovi va filial kassirlariga push

`ba31833` commitidagi Click Edge Function mahalliy Deno, PostgREST va PostgreSQL 16 bilan tekshirildi. Sinov klienti har bir HTTP so'rovini vaqtinchalik Click kaliti bilan imzoladi. O'quvchining boshlang'ich qarzi 650 000 so'm edi. Har bosqichda kassa yozuvlari bazadan olindi va o'quvchining qarzi CRM hisoblash moduli orqali tekshirildi.

| Amal | Click javobidagi `error` | Kassadagi kirim | Qolgan qarz |
| --- | --- | --- | --- |
| To'lovdan oldin | — | 0 ta | 650 000 so'm |
| Birinchi to'lovni tayyorlash va tasdiqlash | 0, 0 | 1 ta, 650 000 so'm | 0 so'm |
| Birinchi to'lov tasdig'ini qayta yuborish | -4 | 1 ta, 650 000 so'm | 0 so'm |
| Ikkinchi to'lovni tayyorlash va tasdiqlashdan oldin bekor qilish | 0, -9 | 1 ta, 650 000 so'm | 0 so'm |

Ikki filial kassirlari uchun alohida Web Push obunalari yaratildi. Mahalliy HTTPS qabul qiluvchi to'lov filialiga yuborilgan bitta xabarni o'sha kassirning kaliti bilan ochdi. Unda sinov o'quvchisi, 650 000 so'm va Moliya sahifasiga havola bor edi. Boshqa filial, takroriy tasdiq va bekor qilingan to'lov uchun xabar kelmadi.

Mahalliy SMTP orqali ro'yxatdan o'tish, tasdiqlash xatini olish, havolani ochish va parol bilan kirish qayta tekshirildi. SMS, Telegram, Web Push, huquqiy sahifalar va ma'lumotlarni yangilash bo'yicha tanlangan 7 fayldagi 33 ta avtomatik test o'tdi.

### Ikki brauzer sessiyasida Supabase Realtime

Ikki alohida Chromium sessiyasi mahalliy GoTrue orqali turli xodimlar sifatida CRM'ga kirdi. Sinovda Supabase PostgreSQL 17.6, Realtime v2.177.1, PostgREST va loyiha migratsiyalari ishlatildi. Administrator sessiyasidagi CRM klienti mijoz ismini o'zgartirdi. Menejerning ochiq mijozlar ro'yxatida yangi ism 415 millisekundda ko'rindi. Brauzer yozuvida aynan shu o'zgarish WebSocket orqali kelgani va sahifa qayta yuklanmagani tasdiqlandi.

Yangi sinov markazida administrator mijozlar ro'yxatidagi tahrirlash tugmasini bosdi, ismni o'zgartirdi va “Saqlash”ni bosdi. Menejerning ikkinchi sessiyasi yangi ismni WebSocket orqali oldi va ochiq ro'yxatda 479 millisekundda ko'rsatdi. Har ikkala o'lchov alohida mahalliy sinov natijasidir.

### Tashqi qabul uchun qolgan ishlar

- Payme va Click kabinetlaridan staging'dagi to'lov manzillariga sinov so'rovlarini yuborish uchun staging markazi va ulangan test hisoblari kerak.
- Staging orqali email, Eskiz SMS, Telegram va push yetkazilishini tekshirish uchun sozlangan xizmatlar va xabar olishga rozilik bergan sinovchilar kerak.
- Ikki jismoniy qurilmada jonli yangilanish, iPhone Safari'da to'lov, chek va mobil menyu, shuningdek filial kassirining qurilmasida push ko'rinishi tekshirilishi kerak.
- Oferta va maxfiylik sahifalariga kiritish uchun tashkilot egasi tasdiqlagan yuridik nom, STIR va manzil kerak.

## 2026-12-09 — bir vaqtda kelgan to'lov tasdiqlari

`6558d92` versiyasida ikkita Click Complete so'rovi bazaga bir paytda yetkazildi. 650 000 so'mlik bitta kirim yozildi, lekin ikkala so'rov ham muvaffaqiyat qaytardi va bir filial kassiriga ikkita push keldi. Tuzatishdan keyin PostgreSQL to'lov qatorini qulflaydi va qaysi so'rov uning holatini o'zgartirganini qaytaradi. Faqat shu tasdiq uchun push yuboriladi.

| Mahalliy HTTP sinovi | Provayder javobi va bazadagi natija |
| --- | --- |
| Click, ikkita musbat Complete | Bitta muvaffaqiyat va bitta “avval to'langan” (-4). Kassada 650 000 so'mlik bitta kirim, qarz 0 so'm. To'lov filialiga bitta shifrlangan push yetdi. Ikkinchi filialga xabar kelmadi. |
| Click, musbat va manfiy Complete | Tasdiq oldin bajarilganda kirim saqlandi va kechikkan bekor qilish -4 qaytardi. Bekor qilish oldin bajarilganda ikkala so'rov -9 qaytardi, kirim ham, push ham yaratilmadi. |
| Payme, ikkita PerformTransaction | Bir xil muvaffaqiyat javobi qaytdi. Oddiy sinov to'lovida kassada bitta kirim, filial kassiriga bitta push bo'ldi. CancelTransaction'dan keyin kassa 0 so'mga, qarz 650 000 so'mga qaytdi. Payme test kaliti bilan alohida yurishda kassa va qarz o'zgarmadi. |

Joylashtirish tartibi — avval `20261209000000_payment_completion.sql` migratsiyasi, keyin `payme` va `click` Edge Function'lari. Sinovlar vaqtinchalik markaz, mahalliy PostgreSQL 16 va push qabul qiluvchi bilan bajarildi.

### Payme to'lovi muddati tugayotganda kelgan ikki so'rov

Avvalgi versiyada muddat ichida tasdiqlangan to'lovni kechikkan so'rov qaytarib yuborishi mumkin edi. Regressiya testida bu xato takroriy CreateTransaction va PerformTransaction uchun kuzatildi. Tuzatish to'lov qatorini qulflab, muddat tugaganda faqat kutayotgan tranzaksiyani bekor qiladi.

Mahalliy Payme va billing-payme HTTP endpointlarining har birida uch holat tekshirildi. So'rovlar 12 soatlik chegaraning ikki tomonida yuborildi. Sinov proksisi bazaga yozish tartibini boshqardi.

| Qaysi so'rov birinchi yozdi | O'quvchi to'lovi | Markaz obunasi |
| --- | --- | --- |
| Tasdiq, keyin kechikkan PerformTransaction | Har ikki javobda o'sha tasdiqlangan to'lov qaytdi. Kassa 650 000 so'm, qarz 0 so'm. | Buyurtma tasdiqlangan holda qoldi va ikki oylik muddat saqlandi. |
| Muddati o'tgan so'rov, keyin tasdiq | Ikkala so'rov -31008 qaytardi. Kirim yozilmadi, qarz 650 000 so'm. | Tranzaksiya -1 holatda, sabab 4. Buyurtma rad etildi. |
| Tasdiq, keyin kechikkan CreateTransaction | Takroriy yaratish -31008 qaytardi. Tasdiqlangan kirim saqlandi. | Buyurtma tasdiqlangan holda qoldi va ikki oylik muddat saqlandi. |

Tasdiqdan keyingi alohida CancelTransaction so'rovi 4-sabab bilan ham qaytarishni bajardi. Kassa va o'quvchi qarzi oldingi qiymatlarga qaytdi, obuna muddatidan ikki oy ayirildi. Joylashtirishda avval `20261209000001_pending_payment_cancellation.sql` migratsiyasi, so'ng `payme` va `billing-payme` Edge Function'lari qo'llanadi.

## 2026-12-13 — Payme sinov xabarlari, bazani yangilash va telefon ekranlari

Payme sinov to'lovi uchun kirim yaratilganda Telegram xabari navbatga tushgan. Baza kirimga `is_test` belgisini keyinroq qo'yadi. Avvalgi `cron` mahalliy Telegram qabul qiluvchisiga bitta xabar yubordi. Tuzatishdan keyin shu sinovda xabarlar soni nolga tushdi. Endi yuborishdan oldin kirimning holati, sinov belgisi, o'quvchi, summa va to'lov provayderi tekshiriladi. Bu navbatda kutib turgan xabarlarga ham tegishli.

| Mahalliy sinov | Natija |
| --- | --- |
| PostgreSQL 16, `6558d92` bazasiga 9-dekabrdagi ikkita migratsiya | Har bir migratsiyadan keyin 26 jadvaldagi 166 yozuvning nazorat summalari o'zgarmadi. Filial va rollar bo'yicha RLS sinovlari eski va yangi sxemada o'tdi. |
| Avval yaratilgan to'lovlarni takror tasdiqlash | Payme 650 000 so'm va Click 300 000 so'm uchun jami ikkita kirim qoldi. Muddati o'tgan alohida to'lov bekor qilindi. |
| Telegram va Eskiz o'rnida mahalliy qabul qiluvchilar | Sinov to'lovidan keyin qarz 650 000 so'mligicha qoldi. Ikki qarzdorga bitta Telegram va bitta SMS eslatmasi, oddiy to'lov uchun bitta Telegram xabari chiqdi. Takror ishga tushirilganda qo'shimcha xabar chiqmadi. |
| Mobil Chromium, o'zbek va rus tillari, 320, 360, 390 va 430 px | 4 ta ochiq sahifa va 11 ta demo bo'limida sahifa kengligi ekrandan oshmadi. 320 px da ruscha davr tanlovi ilgari 40 px tashqariga chiqqan. Endi yil tugmasi, pastki menyu va jadvaldagi yakshanba bosiladi. |
| Bosh sahifa, bo'sh kesh, 390 px, DPR 2 | Ruscha sahifada 22 ta resursdan 20 tasi qoldi, siqilgan hajm 222 923 baytdan 192 950 baytga tushdi. O'zbekchasida 20 tadan 19 taga, 142 505 baytdan 141 076 baytga tushdi. O'lchov Resource Timing API dagi `encodedBodySize` yig'indisi asosida olindi. |

Xabarlar tuzatishi kuchga kirishi uchun `cron` Edge Function'ini yangilash kerak. Tashqi provayderlar bilan qabul sinovi va xizmat egasining huquqiy rekvizitlarini kiritish ochiq qolgan.
