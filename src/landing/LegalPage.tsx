import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { APP_NAME } from '../constants/app'
import { BrandMark } from '../components/ui/BrandMark'
import { getLang, tr } from '../i18n'
import { currentRoute, routeHref } from '../router'
import { LanguageSwitch } from '../components/ui/LanguageSwitch'
import { contactLinks } from '../constants/support'
import './landing.css'
import { analyticsEnabled } from './analytics'

// Huquqiy matnlar — NAMUNA, yurist bilan tekshiring. [Kvadrat qavs]dagi joylar deploy paytida muhit o'zgaruvchilaridan
// to'ldiriladi (VITE_LEGAL_*, kontaktlar — VITE_SUPPORT_*), kod o'zgartirilmaydi. Berilmagani qavsda qoladi
const UPDATED = '2026-11-12'

const env = (value: string | undefined) => (value ?? '').trim()
const LEGAL = {
  company: env(import.meta.env.VITE_LEGAL_COMPANY),
  address: env(import.meta.env.VITE_LEGAL_ADDRESS),
  dataLocation: env(import.meta.env.VITE_LEGAL_DATA_LOCATION),
  payment: env(import.meta.env.VITE_LEGAL_PAYMENT),
  refund: env(import.meta.env.VITE_LEGAL_REFUND),
  supportHours: env(import.meta.env.VITE_LEGAL_SUPPORT_HOURS),
}

// Aloqa: sozlangan kontaktlar (Telegram, telefon, email) vergul bilan
function contactsText(): string {
  return contactLinks().map((link) => link.value).join(', ')
}

// Berilmagan rekvizit: ishlab chiqishda — [qavs] eslatma (to'ldirish kerakligi ko'rinsin); tayyor saytda — oddiy
// neytral matn (mijozga "[...]" ko'rinmasin, QA-04). Build paytida ogohlantirish — vite.config.ts (legalEnvWarning)
function Fill({ value, placeholder, fallback }: { value: string; placeholder: string; fallback: string }) {
  if (value) return <strong>{value}</strong>
  return import.meta.env.PROD ? <>{fallback}</> : <strong>[{placeholder}]</strong>
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function Privacy() {
  return (
    <>
      <h1>Maxfiylik siyosati</h1>
      <p className="muted">Oxirgi yangilanish: {UPDATED}</p>
      <Section title="1. Umumiy qoidalar">
        <p>
          Ushbu siyosat {APP_NAME} xizmati (keyingi o'rinlarda — «Xizmat») foydalanuvchilari va ular kiritadigan shaxsga doir ma'lumotlar
          qanday yig'ilishi, saqlanishi va himoya qilinishini tushuntiradi. Xizmat egasi: <Fill value={[LEGAL.company, LEGAL.address].filter(Boolean).join(', ')} placeholder="Kompaniya nomi, STIR, manzil" fallback="sayt egasi (rekvizitlar so'rov bo'yicha beriladi)" />.
        </p>
        <p>Siyosat O'zbekiston Respublikasining «Shaxsga doir ma'lumotlar to'g'risida»gi Qonuni talablariga muvofiq tuzilgan.</p>
      </Section>
      <Section title="2. Qanday ma'lumotlar yig'iladi">
        <ul>
          <li>Hisob ma'lumotlari: markaz nomi, xodimlarning ismi, lavozimi, logini (parollar faqat shifrlangan xesh ko'rinishida).</li>
          <li>Markaz o'zi kiritadigan ma'lumotlar: mijozlar (ism, telefon, email, kurs, izoh), to'lovlar va xarajatlar.</li>
          <li>Texnik ma'lumotlar: kirish vaqti, brauzer va qurilma turi, amallar jurnali, ilovada yuz bergan xatolar (tuzatish uchun).</li>
          {analyticsEnabled() && <li>Bosh sahifaga tashriflar statistikasi (Yandex Metrika) — shaxsni aniqlamaydi, ilova ichida ishlatilmaydi.</li>}
        </ul>
      </Section>
      <Section title="3. Ma'lumotlardan foydalanish maqsadi">
        <p>
          Ma'lumotlar faqat Xizmatni ko'rsatish uchun ishlatiladi: hisob yuritish, hisobotlar, xavfsizlik va yordam. Ma'lumotlar uchinchi
          shaxslarga sotilmaydi va reklama uchun berilmaydi.
        </p>
      </Section>
      <Section title="4. Ma'lumot egasi va operator">
        <p>
          Markaz o'z mijozlarining shaxsga doir ma'lumotlari uchun mas'ul (egasi/operatori) hisoblanadi va ularni qonuniy asosda
          (jumladan, mijozning roziligi bilan) kiritishi shart. Xizmat egasi bu ma'lumotlarni markaz topshirig'i bo'yicha qayta ishlaydi.
        </p>
      </Section>
      <Section title="5. Saqlash joyi va muddati">
        <p>
          Lokal rejimda ma'lumotlar foydalanuvchi brauzerida saqlanadi. Bulutli rejimda — <Fill value={LEGAL.dataLocation} placeholder="server joylashuvi" fallback="xizmat ko'rsatuvchi hosting provayderi" />dagi
          serverlarda. O'zbekiston fuqarolarining shaxsga doir ma'lumotlari qonunchilik talabiga ko'ra O'zbekiston hududidagi
          serverlarda saqlanishi lozim — bulutli rejimni yoqishdan oldin buni tekshiring.
        </p>
        <p>Hisob o'chirilgach ma'lumotlar 30 kun ichida o'chiriladi (qonun talab qilgan hollar bundan mustasno).</p>
      </Section>
      <Section title="6. Himoya">
        <p>
          Parollar PBKDF2 algoritmi bilan xeshlanadi, ulanish HTTPS orqali, har bir xodim faqat roliga mos ma'lumotni ko'radi, barcha
          muhim amallar jurnalga yoziladi.
        </p>
      </Section>
      <Section title="7. Huquqlaringiz">
        <p>
          Siz o'zingiz haqingizdagi ma'lumotni ko'rish, tuzatish, o'chirish va qayta ishlashga roziligingizni qaytarib olish huquqiga
          egasiz. Murojaat: <Fill value={contactsText()} placeholder="email yoki telefon" fallback="Yordam bo'limidagi aloqa kanallari orqali" />.
        </p>
      </Section>
      <Section title="8. O'zgarishlar">
        <p>Siyosat o'zgarsa, yangi tahriri shu sahifada e'lon qilinadi va yangilanish sanasi ko'rsatiladi.</p>
      </Section>
    </>
  )
}

function Terms() {
  return (
    <>
      <h1>Foydalanish shartlari</h1>
      <p className="muted">Oxirgi yangilanish: {UPDATED}</p>
      <Section title="1. Taraflar va predmet">
        <p>
          Ushbu shartlar <Fill value={LEGAL.company} placeholder="Kompaniya nomi, STIR" fallback="xizmat egasi" /> (keyingi o'rinlarda — «Ijrochi») va {APP_NAME} xizmatidan
          foydalanuvchi tashkilot yoki shaxs (keyingi o'rinlarda — «Foydalanuvchi») o'rtasidagi munosabatlarni tartibga soladi.
          Ro'yxatdan o'tish shartlarga rozilik bildirishni anglatadi (ommaviy oferta).
        </p>
      </Section>
      <Section title="2. Xizmat">
        <p>
          Ijrochi Foydalanuvchiga mijozlar, to'lovlar va hisobotlarni yuritish uchun onlayn dasturdan foydalanish huquqini beradi.
          Imkoniyatlar tanlangan tarifga bog'liq.
        </p>
      </Section>
      <Section title="3. Sinov muddati va to'lov">
        <ul>
          <li>Birinchi 14 kun — bepul sinov, barcha asosiy imkoniyatlar bilan.</li>
          <li>Keyin xizmat tanlangan tarif bo'yicha oyma-oy oldindan to'lanadi: <Fill value={LEGAL.payment} placeholder="to'lov usullari: Click, Payme, bank o'tkazmasi" fallback="bank o'tkazmasi yoki kelishilgan boshqa usulda" />.</li>
          <li>To'lov o'z vaqtida qilinmasa, hisob faqat ko'rish rejimiga o'tkazilishi mumkin; ma'lumotlar o'chirilmaydi.</li>
        </ul>
      </Section>
      <Section title="4. Foydalanuvchi majburiyatlari">
        <ul>
          <li>Kiritilgan ma'lumotlar qonuniy va to'g'ri bo'lishi, mijozlar roziligi olingan bo'lishi.</li>
          <li>Login va parollarni boshqalarga bermaslik, xodim ishdan ketsa uni bloklash.</li>
          <li>Xizmatdan noqonuniy maqsadlarda foydalanmaslik.</li>
        </ul>
      </Section>
      <Section title="5. Ijrochi majburiyatlari">
        <ul>
          <li>Xizmatning barqaror ishlashini ta'minlash (rejali ishlar haqida oldindan xabar berish).</li>
          <li>Ma'lumotlarni maxfiy saqlash va Maxfiylik siyosatiga rioya qilish.</li>
          <li>
            Yordam: <Fill value={[LEGAL.supportHours, contactsText()].filter(Boolean).join(' · ')} placeholder="ish vaqti va aloqa kanali" fallback="Yordam bo'limidagi aloqa kanallari orqali" />.
          </li>
        </ul>
      </Section>
      <Section title="6. Javobgarlik">
        <p>
          Ijrochi Foydalanuvchi kiritgan ma'lumotlar mazmuni, shuningdek uchinchi shaxslar (internet provayderi, elektr ta'minoti) aybi bilan
          yuzaga kelgan uzilishlar uchun javob bermaydi. Lokal rejimda zaxira nusxa olish Foydalanuvchi zimmasida.
        </p>
      </Section>
      <Section title="7. Shartnomani bekor qilish">
        <p>
          Foydalanuvchi istalgan vaqtda xizmatdan voz kechishi mumkin. Ijrochi so'rov bo'yicha ma'lumotlarni JSON/Excel ko'rinishida
          beradi. To'langan davr uchun qaytarish: <Fill value={LEGAL.refund} placeholder="shartlar" fallback="taraflar kelishuviga ko'ra" />.
        </p>
      </Section>
      <Section title="8. Nizolar">
        <p>Nizolar muzokara yo'li bilan, kelishilmasa — O'zbekiston Respublikasi qonunchiligiga muvofiq sudda hal qilinadi.</p>
      </Section>
      <Section title="9. Aloqa">
        <p>
          <Fill value={[LEGAL.company, LEGAL.address, contactsText()].filter(Boolean).join(', ')} placeholder="Kompaniya nomi, manzil, telefon, email" fallback="Yordam bo'limidagi aloqa kanallari orqali murojaat qiling." />
        </p>
      </Section>
    </>
  )
}

// Русская версия (тот же текст; реквизиты — из тех же переменных окружения)
function PrivacyRu() {
  return (
    <>
      <h1>Политика конфиденциальности</h1>
      <p className="muted">Последнее обновление: {UPDATED}</p>
      <Section title="1. Общие положения">
        <p>
          Настоящая политика объясняет, как собираются, хранятся и защищаются данные пользователей сервиса {APP_NAME} (далее — «Сервис»)
          и персональные данные, которые они вносят. Владелец Сервиса: <Fill value={[LEGAL.company, LEGAL.address].filter(Boolean).join(', ')} placeholder="Название компании, ИНН, адрес" fallback="владелец сайта (реквизиты предоставляются по запросу)" />.
        </p>
        <p>Политика составлена в соответствии с Законом Республики Узбекистан «О персональных данных».</p>
      </Section>
      <Section title="2. Какие данные собираются">
        <ul>
          <li>Данные учётной записи: название центра, имя, должность и логин сотрудников (пароли — только в виде зашифрованного хеша).</li>
          <li>Данные, которые вносит сам центр: клиенты (имя, телефон, email, курс, заметка), оплаты и расходы.</li>
          <li>Технические данные: время входа, тип браузера и устройства, журнал действий, ошибки в приложении (для исправления).</li>
          {analyticsEnabled() && <li>Статистика посещений главной страницы (Яндекс Метрика) — без идентификации личности, внутри приложения не используется.</li>}
        </ul>
      </Section>
      <Section title="3. Цели использования данных">
        <p>
          Данные используются только для работы Сервиса: ведение учёта, отчёты, безопасность и поддержка. Данные не продаются третьим
          лицам и не передаются для рекламы.
        </p>
      </Section>
      <Section title="4. Владелец данных и оператор">
        <p>
          Центр является владельцем (оператором) персональных данных своих клиентов и обязан вносить их на законном основании
          (в том числе с согласия клиента). Владелец Сервиса обрабатывает эти данные по поручению центра.
        </p>
      </Section>
      <Section title="5. Место и срок хранения">
        <p>
          В локальном режиме данные хранятся в браузере пользователя. В облачном режиме — на серверах{' '}
          <Fill value={LEGAL.dataLocation} placeholder="расположение сервера" fallback="хостинг-провайдера, оказывающего услуги" />. По требованию
          законодательства персональные данные граждан Узбекистана должны храниться на серверах на территории Узбекистана — проверьте
          это перед включением облачного режима.
        </p>
        <p>После удаления учётной записи данные удаляются в течение 30 дней (кроме случаев, предусмотренных законом).</p>
      </Section>
      <Section title="6. Защита">
        <p>
          Пароли хешируются алгоритмом PBKDF2, соединение — по HTTPS, каждый сотрудник видит только данные, соответствующие его роли,
          все важные действия записываются в журнал.
        </p>
      </Section>
      <Section title="7. Ваши права">
        <p>
          Вы вправе просматривать, исправлять и удалять данные о себе, а также отозвать согласие на их обработку. Обращения:{' '}
          <Fill value={contactsText()} placeholder="email или телефон" fallback="через каналы связи в разделе «Помощь»" />.
        </p>
      </Section>
      <Section title="8. Изменения">
        <p>При изменении политики новая редакция публикуется на этой странице с указанием даты обновления.</p>
      </Section>
    </>
  )
}

function TermsRu() {
  return (
    <>
      <h1>Условия использования</h1>
      <p className="muted">Последнее обновление: {UPDATED}</p>
      <Section title="1. Стороны и предмет">
        <p>
          Настоящие условия регулируют отношения между <Fill value={LEGAL.company} placeholder="Название компании, ИНН" fallback="владельцем сервиса" /> (далее —
          «Исполнитель») и организацией или лицом, использующим сервис {APP_NAME} (далее — «Пользователь»). Регистрация означает
          согласие с условиями (публичная оферта).
        </p>
      </Section>
      <Section title="2. Сервис">
        <p>
          Исполнитель предоставляет Пользователю право использовать онлайн-программу для учёта клиентов, оплат и отчётов. Возможности
          зависят от выбранного тарифа.
        </p>
      </Section>
      <Section title="3. Пробный период и оплата">
        <ul>
          <li>Первые 14 дней — бесплатный пробный период со всеми основными возможностями.</li>
          <li>Далее сервис оплачивается помесячно вперёд по выбранному тарифу: <Fill value={LEGAL.payment} placeholder="способы оплаты: Click, Payme, банковский перевод" fallback="банковским переводом или другим согласованным способом" />.</li>
          <li>При несвоевременной оплате учётная запись может быть переведена в режим только просмотра; данные не удаляются.</li>
        </ul>
      </Section>
      <Section title="4. Обязанности Пользователя">
        <ul>
          <li>Вносимые данные должны быть законными и достоверными, согласие клиентов должно быть получено.</li>
          <li>Не передавать логины и пароли другим лицам, блокировать сотрудника при его увольнении.</li>
          <li>Не использовать сервис в незаконных целях.</li>
        </ul>
      </Section>
      <Section title="5. Обязанности Исполнителя">
        <ul>
          <li>Обеспечивать стабильную работу сервиса (заранее сообщать о плановых работах).</li>
          <li>Хранить данные конфиденциально и соблюдать Политику конфиденциальности.</li>
          <li>
            Поддержка: <Fill value={[LEGAL.supportHours, contactsText()].filter(Boolean).join(' · ')} placeholder="часы работы и канал связи" fallback="через каналы связи в разделе «Помощь»" />.
          </li>
        </ul>
      </Section>
      <Section title="6. Ответственность">
        <p>
          Исполнитель не отвечает за содержание данных, внесённых Пользователем, а также за перебои по вине третьих лиц
          (интернет-провайдер, электроснабжение). В локальном режиме резервное копирование — обязанность Пользователя.
        </p>
      </Section>
      <Section title="7. Расторжение">
        <p>
          Пользователь может отказаться от сервиса в любое время. По запросу Исполнитель предоставляет данные в формате JSON/Excel.
          Возврат за оплаченный период: <Fill value={LEGAL.refund} placeholder="условия" fallback="по соглашению сторон" />.
        </p>
      </Section>
      <Section title="8. Споры">
        <p>Споры решаются путём переговоров, а при недостижении согласия — в суде в соответствии с законодательством Республики Узбекистан.</p>
      </Section>
      <Section title="9. Контакты">
        <p>
          <Fill value={[LEGAL.company, LEGAL.address, contactsText()].filter(Boolean).join(', ')} placeholder="Название компании, адрес, телефон, email" fallback="Обращайтесь через каналы связи в разделе «Помощь»." />
        </p>
      </Section>
    </>
  )
}

export function LegalPage() {
  const route = currentRoute()
  const ru = getLang() === 'ru'
  useEffect(() => {
    document.title = `${route === 'privacy' ? tr('Maxfiylik siyosati') : tr('Foydalanish shartlari')} · ${APP_NAME}`
  }, [route])

  return (
    <div className="lp">
      <header className="lp-header">
        <a className="lp-brand" href={routeHref('landing')}>
          <span className="logo-mark" aria-hidden="true">
            <BrandMark />
          </span>
          <strong>{APP_NAME}</strong>
        </a>
        <div className="lp-header-actions">
          <LanguageSwitch />
          <a className="btn btn-ghost" href={routeHref('app')}>
            {tr('Kirish')}
          </a>
        </div>
      </header>
      <main className="lp-legal" lang={ru ? 'ru' : 'uz'}>
        {/* QA-04: rekvizitlar (kompaniya, manzil) berilgach "namuna" ogohlantirishi ko'rinmaydi */}
        {(!LEGAL.company || !LEGAL.address) && (
          <p className="notice notice-warning">
            {import.meta.env.PROD
              ? tr('Bu hujjat namuna. Xizmat egasining rekvizitlari hali to\'liq kiritilmagan.')
              : tr('Bu hujjat namuna. E\'lon qilishdan oldin kvadrat qavs ichidagi ma\'lumotlarni to\'ldiring va yurist bilan tekshiring.')}
          </p>
        )}
        {route === 'privacy' ? ru ? <PrivacyRu /> : <Privacy /> : ru ? <TermsRu /> : <Terms />}
        <p className="lp-legal-links">
          <a href={routeHref('landing')}>← {tr('Bosh sahifa')}</a>
          <a href={routeHref(route === 'privacy' ? 'terms' : 'privacy')}>{route === 'privacy' ? tr('Foydalanish shartlari') : tr('Maxfiylik siyosati')}</a>
        </p>
      </main>
    </div>
  )
}
