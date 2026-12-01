import { tr } from '../../i18n'
import type { Settings } from '../../types/dashboard.types'
import { formatDateWith } from '../../utils/format'

export interface CertificateData {
  studentName: string
  courseName: string
  groupName: string
  startDate: string
  endDate?: string
  // Davomat va o'rtacha baho (foizda) — bo'lmasa ko'rsatilmaydi
  attendance: number | null
  grade: number | null
  teacherName?: string
  number: string
  issuedAt: string
  // Bulut: tekshirish havolasi (/verify?c=<kod>)
  verifyUrl?: string
}

// Kursni tamomlaganlik sertifikati (A4 albom): markaz nomi va logotipi, o'quvchi, kurs, muddat, natijalar, imzolar
export function Certificate({ data, settings }: { data: CertificateData; settings: Settings }) {
  const date = (iso: string) => formatDateWith(iso.length === 10 ? `${iso}T12:00:00` : iso, settings.dateFormat)
  const period = data.endDate ? `${date(data.startDate)} — ${date(data.endDate)}` : tr('{0} dan', { 0: date(data.startDate) })
  return (
    <article className="certificate" aria-label={tr('Sertifikat')}>
      <header className="certificate-head">
        {settings.logoImage ? <img src={settings.logoImage} alt="" className="certificate-logo" /> : null}
        <strong>{settings.orgName}</strong>
      </header>
      <h1>{tr('Sertifikat')}</h1>
      <p className="certificate-lead">{tr('Ushbu sertifikat')}</p>
      <p className="certificate-name">{data.studentName}</p>
      <p className="certificate-text">
        {tr('«{0}» kursini ({1}) muvaffaqiyatli tamomlaganligini tasdiqlaydi.', { 0: data.courseName, 1: data.groupName })}
      </p>
      <dl className="certificate-facts">
        <div>
          <dt>{tr('O\'qish muddati')}</dt>
          <dd>{period}</dd>
        </div>
        {data.attendance !== null && (
          <div>
            <dt>{tr('Davomat')}</dt>
            <dd>{Math.round(data.attendance)}%</dd>
          </div>
        )}
        {data.grade !== null && (
          <div>
            <dt>{tr('O\'rtacha baho')}</dt>
            <dd>{Math.round(data.grade)}%</dd>
          </div>
        )}
      </dl>
      <footer className="certificate-foot">
        <div>
          <span className="certificate-line" />
          <small>{data.teacherName ? tr('O\'qituvchi: {0}', { 0: data.teacherName }) : tr('O\'qituvchi')}</small>
        </div>
        <div>
          <span className="certificate-line" />
          <small>{tr('Rahbar')}</small>
        </div>
        <div className="certificate-meta">
          <small>{tr('№ {0}', { 0: data.number })}</small>
          <small>{date(data.issuedAt)}</small>
        </div>
      </footer>
      {data.verifyUrl && <p className="certificate-verify">{tr('Haqiqiyligini tekshirish: {0}', { 0: data.verifyUrl })}</p>}
    </article>
  )
}
