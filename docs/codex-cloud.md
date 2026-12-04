# Codex Cloud muhitida EduFlow CRM

Muhitni tayyorlash uchun mavjud repozitoriyda quyidagi buyruqni bajaring.

```sh
cd /workspace/eduflow-crm
sh scripts/codex-cloud-setup.sh
```

Har yangi terminalda loyiha papkasiga o'ting va o'rnatilgan Node.js versiyasini tanlang.

```sh
cd /workspace/eduflow-crm
export PATH="/workspace/.eduflow-tools/node_modules/.bin:$PATH"
export npm_config_cache=/tmp/eduflow-npm-cache
```

Ilovani ishga tushirish uchun quyidagi buyruqni bajaring.

```sh
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Muhit ichidagi brauzerda `http://127.0.0.1:5173/app?demo=1` manzilini oching.
“Demo rejim” belgisi ko'rinishi va “Mijozlar va lidlar” bo'limida namunaviy mijozlar yuklanishi kerak.
Lokal demo Supabase kalitlarisiz ishlaydi.

## Tekshiruvlar

Alohida terminalda `npm run check` tiplar, lint, testlar, production build va hisob-kitob kodining mosligini tekshiradi.
Parallel testlarda kutish vaqti tugasa, unit testlarni `npm test -- --maxWorkers=1` bilan ketma-ket ishga tushiring.

Kompyuter va telefon sinovlari uchun muhitdagi Chromium brauzeridan foydalaning.

```sh
npm run build
PW_CHROMIUM_PATH=/usr/bin/chromium npm run e2e -- --workers=2
```

Playwright sinov serverlarini 4174 va 4175-portlarda o'zi ishga tushiradi.
