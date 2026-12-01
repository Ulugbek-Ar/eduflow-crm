# EduFlow CRM — foydalanuvchi qo'llanmasi

O'quv markazi xodimlari uchun: administrator, menejer, kassir va o'qituvchi. Har bo'lim 1–2 daqiqada o'qiladi.

**Mundarija:** [1. Kirish](#1-kirish) · [2. Birinchi sozlash](#2-birinchi-sozlash-administrator) ·
[3. Lid va o'quvchilar](#3-lidlar-va-oquvchilar) · [4. Guruhlar](#4-guruhlar-va-dars-jadvali) ·
[5. Davomat](#5-davomat) · [6. Baholar va uy vazifalari](#6-baholar-uy-vazifalari-sertifikat) ·
[7. To'lovlar](#7-tolovlar-kassa-va-qarzdorlar) · [8. O'qituvchilar](#8-oqituvchilar-va-maosh) ·
[9. Hisobotlar](#9-hisobotlar) · [10. Ota-onalar](#10-ota-onalar-bilan-aloqa) ·
[11. Xodimlar](#11-xodimlar-va-rollar) · [12. Telefonda](#12-telefonda-ishlash) · [13. Savollar](#13-kop-beriladigan-savollar)

---

## 1. Kirish

1. Brauzerda markaz saytini oching va **"Kirish"** ni bosing.
2. Login (email) va parolni kiriting. Parolni administrator beradi.
3. Birinchi kirishda qisqa **tanishtiruv** chiqadi — "Keyingi" bilan o'ting yoki "O'tkazib yuborish".

> Parolni unutdingizmi? Administratorga murojaat qiling — u Boshqaruv bo'limida yangi parol beradi.

Tilni o'zgartirish: yuqori o'ngdagi profil menyusi → **O'zbekcha / Русский**. Qorong'i mavzu ham shu yerda.

![Umumiy ko'rinish](overview-light.jpg)

---

## 2. Birinchi sozlash (administrator)

**Sozlash ustasi** birinchi ochilishda o'zi chiqadi:

1. Markaz nomi, telefon, manzil, logo.
2. Kurslar (masalan, "Ingliz tili", "Matematika") va oylik narxi.
3. Administrator hisobi.

Keyin **Umumiy ko'rinish** sahifasidagi **"Boshlash qadamlari"** bo'yicha boring: o'qituvchi qo'shish → guruh ochish →
o'quvchi qo'shish → birinchi to'lov.

**Excel'dan ko'chirish:** Mijozlar va lidlar → **Import** → faylni tanlang → ustunlarni moslang (Ism, Telefon, …) →
"Import qilish". Takroriy telefon raqamlar ogohlantiriladi.

![Import](import-light.jpg)

---

## 3. Lidlar va o'quvchilar

**Mijozlar va lidlar** bo'limi.

- **Yangi qo'shish:** yuqoridagi **"Qo'shish"** → "Mijoz". Ism va telefon yetarli; qayerdan kelgani (Instagram, tanish…)
  tahlil uchun foydali.
- **Sotuv voronkasi (Kanban):** "Kanban" tugmasi. Kartani sudrab keyingi bosqichga o'tkazing: Yangi lid → Qo'ng'iroq →
  Sinov darsi → To'lov qildi.
- **O'quvchi kartasi:** ismni bosing. Bu yerda: guruhlari, to'lovlari, qarzi, davomati, o'rtacha bahosi; tugmalar —
  to'lov qabul qilish, eslatma, kartani chop etish, sertifikat.
- **O'chirish:** o'chirilgan narsa 30 kun **savatchada** turadi (Boshqaruv → "Savatcha"). Darhol "Bekor qilish" ham bor.

![Kanban](kanban-light.jpg)

---

## 4. Guruhlar va dars jadvali

**Guruhlar** → **"Qo'shish"** → "Guruh": kurs, o'qituvchi, kunlar (Du/Cho/Ju), vaqt, xona, sig'im, oylik narx.

O'quvchini guruhga qo'shish: guruh kartasi → **O'quvchilar** → "Qo'shish". Guruhdan o'chirilsa, keyingi oydan qarz
hisoblanmaydi.

**Dars jadvali** — haftalik ko'rinish: qaysi xonada, qachon, kim dars beradi. Bir xonaga yoki bir o'qituvchiga bir vaqtda ikki dars qo'yilsa — qizil chegara bilan ko'rsatiladi.

![Guruhlar](groups-light.jpg)

---

## 5. Davomat

**Tez usul (o'qituvchi, telefonda):** pastki menyu → **Davomat** → bugungi dars → har o'quvchi uchun **Keldi**, **Kechikdi**,
**Kelmadi** yoki **Sababli** ni bosing (hamma kelgan bo'lsa — **"Hammasi keldi"**). Saqlash avtomatik.

**Oylik setka:** guruh kartasi → **Davomat** — butun oy bir jadvalda; katakni bosib o'zgartirasiz.

Telegram bot ulangan bo'lsa, o'quvchi kelmasa ota-onaga darhol xabar boradi.

![Davomat setkasi](attendance-light.jpg)

---

## 6. Baholar, uy vazifalari, sertifikat

**Baholar:** guruh kartasi → **Baholar** → **"Imtihon qo'shish"** (nomi, sanasi, eng yuqori ball) → har o'quvchiga ball
yozing. O'rtacha baho foizda hisoblanadi. **CSV / Excel** tugmasi bilan yuklab olinadi.

![Baholar](grades-light.jpg)

**Uy vazifalari:** guruh kartasi → **Uy vazifalari** → **"Vazifa berish"** (mavzu, matn, muddat). Bajarganlarga belgi
qo'ying. Ota-ona vazifani botda va kabinetda ko'radi.

![Uy vazifalari](homework-dark.jpg)

**Sertifikat:** o'quvchi kartasi → "Guruhlari" ro'yxatida guruh qatoridagi **sertifikat** belgisi → chop etish (A4).
Bulutli rejimda sertifikatda **tekshirish kodi** bo'ladi: istalgan kishi saytdagi `/verify` sahifasida haqiqiyligini
tekshiradi. Xato berilgan bo'lsa — o'quvchi kartasi → "Berilgan sertifikatlar" → **"Bekor qilish"**.

---

## 7. To'lovlar, kassa va qarzdorlar

**To'lov qabul qilish:** o'quvchi kartasi → **"To'lov"** (yoki "Qo'shish" → "To'lov"). Summa va oy o'zi taklif qilinadi;
usul — naqd, karta, o'tkazma. Saqlagach **chek** chiqarish mumkin (80 mm termoprinter yoki A4).

**Moliya va kassa:** barcha kirim/chiqim, kassa balansi, xarajat qo'shish (ijara, kommunal…).

**Qarzdorlar:** Moliya va kassa → "Qarzdorlar" — kim, qancha, qaysi oy uchun. Qator yonidagi **eslatma** tugmasi:
- matnni nusxalab Telegram/WhatsApp'ga yuborish;
- yoki **SMS** (Eskiz ulangan bo'lsa) — bir yoki bir nechta qarzdorga birdan.

**Onlayn to'lov (Payme / Click):** eslatmada shaxsiy to'lov havolasi bo'ladi. Ota-ona to'lasa, kassaga **"To'langan"** bo'lib
o'zi tushadi va sizga xabar keladi.

![Moliya](finance-light.jpg)

---

## 8. O'qituvchilar va maosh

**O'qituvchilar** → "Qo'shish": ism, telefon, maosh turi (guruh to'lovidan **foiz** yoki **belgilangan** summa).

**Maosh** tabi: oy tanlang — har o'qituvchiga hisoblangan summa. **"Maosh to'lash"** bosilsa kassadan "Maosh" xarajati yoziladi.

O'qituvchiga ilovaga kirish kerak bo'lsa: Boshqaruv → Xodimlar → "Qo'shish", rol — **O'qituvchi**, va uni
o'qituvchi kartasiga bog'lang. U faqat o'z guruhlarini ko'radi.

---

## 9. Hisobotlar

**Tahlil va hisobotlar:** daromad oylar bo'yicha, kurs va filiallar bo'yicha, lidlar qayerdan kelgani, konversiya
("10 lidan nechtasi to'lov qildi"), davomat foizi. Har jadval **Excel**ga yuklab olinadi.

Yuqoridagi **filial** tanlagichi bilan bitta filialni yoki hammasini ko'rasiz.

![Hisobotlar](analytics-dark.jpg)

---

## 10. Ota-onalar bilan aloqa

| Usul | Qanday ulanadi | Ota-ona nimani ko'radi |
| --- | --- | --- |
| **Telegram bot** | O'quvchi kartasi → "Ulash havolasi" → ota-onaga yuboring (yoki ota-ona botga telefon raqamini yuboradi) | Dars qoldirilsa va to'lov qabul qilinsa xabar; qarz, davomat, jadval, baholar, vazifalar |
| **Veb-kabinet** | O'quvchi kartasi → "Kabinet havolasi" → nusxalab yuboring | Brauzerda: qarz (onlayn to'lash bilan), davomat, baholar, vazifalar, jadval. Faqat ko'rish |
| **SMS** | Qarzdorlar → eslatma → SMS | Qarz eslatmasi va to'lov havolasi |

Havolani bekor qilish mumkin — eski havola ishlamay qoladi.

---

## 11. Xodimlar va rollar

**Boshqaruv** → **Xodimlar** (faqat administrator).

| Rol | Nima qila oladi |
| --- | --- |
| Administrator | Hammasi, jumladan xodimlar va sozlamalar |
| Menejer | Mijozlar, lidlar, guruhlar, to'lov qabul qilish |
| Kassir / Buxgalter | Moliya, maosh, hisobotlar |
| O'qituvchi | Faqat o'z guruhlari, jadvali, davomati va baholari |
| Kuzatuvchi | Faqat ko'rish |

**Amallar jurnali** (Boshqaruv → "Amallar jurnali"): kim, qachon, nimani o'zgartirdi. Xodim ketsa — uni **bloklang**, u darhol
tizimdan chiqadi.

![Boshqaruv](admin-dark.jpg)

---

## 12. Telefonda ishlash

- Saytni telefonda oching — pastki menyu va katta **"+"** tugmasi chiqadi.
- **Ilova sifatida o'rnatish:** profil menyusi → **"Ilovani o'rnatish"**. iPhone'da: Safari → "Ulashish" → "Bosh ekranga
  qo'shish".
- **Bildirishnomalar:** Sozlamalar → Profil → "Shu qurilmaga bildirishnomalar" → Yoqish (onlayn to'lov tushganda xabar).
- **Internet uzilsa:** yuqorida sariq chiziq chiqadi; kiritganlaringiz saqlanib turadi va internet qaytganda yuboriladi.

![Telefonda](mobile-light.jpg)

---

## 13. Ko'p beriladigan savollar

**Qarz noto'g'ri ko'rsatilyapti?** O'quvchining guruhga qo'shilgan sanasi va guruhning oylik narxini tekshiring (o'quvchi
kartasi → Guruhlari). Chegirma bo'lsa — o'sha yerda kiritiladi.

**To'lovni xato kiritdim.** Moliya va kassa → to'lov qatori → tahrirlash yoki o'chirish (savatchaga tushadi).

**O'quvchi boshqa guruhga o'tdi.** Eski guruhdan "Guruhdan o'chirish", yangisiga "Qo'shish" — qarz shu bo'yicha qayta hisoblanadi.

**Ma'lumotni qanday saqlab qo'yaman?** Sozlamalar → Ma'lumotlar → **"JSON zaxira"** (qaytarish — "Zaxiradan tiklash"). Bulutli rejimda zaxira har kuni
o'zi olinadi (7 kun saqlanadi).

**Tarifni uzaytirish.** Sozlamalar → Tarif → Payme orqali to'lash yoki rekvizit bo'yicha to'lab "To'lov qildim".

**Yordam kerak.** Ilovadagi **Yordam** bo'limi — savol-javob va qo'llab-quvvatlash kontaktlari.
