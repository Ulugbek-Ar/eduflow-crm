import { useEffect, useState } from 'react'
import { APP_NAME } from '../constants/app'
import { BrandMark } from '../components/ui/BrandMark'
import { LanguageSwitch } from '../components/ui/LanguageSwitch'
import { cloudConfig } from '../data/config'
import { getLang, tr } from '../i18n'
import { formatNumber } from '../utils/format'
import './landing.css'

// Edge Function "parent" javobi (engine.customerReports bilan bir xil)
export interface ParentReport {
  name: string
  debt: number
  advance: number
  link: string | null
  currency: string
  groups: Array<{ name: string; days: string[]; startTime: string; endTime: string; room: string }>
  attendance: { present: number; absent: number; rate: number | null; recent: Array<{ date: string; status: 'present' | 'absent'; group: string }> }
  grades?: Array<{ title: string; date: string; score: number; maxScore: number; group: string }>
  debtParts?: Array<{ label: string; debt: number; months: string[] }>
  homework?: Array<{ title: string; due: string; note: string; done: boolean; group: string }>
}

export interface ParentResponse {
  center: { name: string; phone: string; address: string }
  report: ParentReport
}

type State = { kind: 'loading' } | { kind: 'error'; notFound: boolean } | { kind: 'ready'; data: ParentResponse }

const DAYS: Record<string, string> = { mon: 'Du', tue: 'Se', wed: 'Cho', thu: 'Pa', fri: 'Ju', sat: 'Sha', sun: 'Ya' }
const dm = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}`
const score = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))
const money = (amount: number, currency: string) => (currency === 'USD' ? `$${formatNumber(amount)}` : `${formatNumber(amount)} ${tr('so\'m')}`)

// Ota-onalar kabineti: markaz bergan maxfiy havola (/parent?t=...) — farzandning qarzi, davomati, baholari va jadvali.
// Kirish yo'q, faqat o'qish; ma'lumot har ochilganda serverdan
export function ParentPage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [token] = useState(() => new URLSearchParams(window.location.search).get('t') ?? '')

  useEffect(() => {
    document.title = `${tr('Ota-onalar kabineti')} · ${APP_NAME}`
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.append(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    const config = cloudConfig()
    let alive = true
    const done = (next: State) => alive && setState(next)
    if (!config || !/^[0-9a-f]{48}$/.test(token)) {
      queueMicrotask(() => done({ kind: 'error', notFound: true }))
    } else {
      fetch(`${config.url}/functions/v1/parent?t=${token}&lang=${getLang()}`, { headers: { apikey: config.anonKey }, cache: 'no-store' })
        .then(async (res) => {
          if (res.status === 404) return done({ kind: 'error', notFound: true })
          if (!res.ok) return done({ kind: 'error', notFound: false })
          done({ kind: 'ready', data: (await res.json()) as ParentResponse })
        })
        .catch(() => done({ kind: 'error', notFound: false }))
    }
    return () => {
      alive = false
    }
  }, [token])

  return (
    <div className="lp parent">
      <header className="lp-header">
        <span className="lp-brand">
          <span className="logo-mark" aria-hidden="true">
            <BrandMark />
          </span>
          <strong>{state.kind === 'ready' && state.data.center.name ? state.data.center.name : APP_NAME}</strong>
        </span>
        <LanguageSwitch />
      </header>
      <main className="parent-main">
        {state.kind === 'loading' && <p className="muted">{tr('Yuklanmoqda...')}</p>}
        {state.kind === 'error' && (
          <div className="card" role="alert">
            <h1>{state.notFound ? tr('Havola noto\'g\'ri yoki eskirgan') : tr('Ma\'lumotni yuklab bo\'lmadi')}</h1>
            <p className="muted">{state.notFound ? tr('Markazdan yangi havolani so\'rang.') : tr('Internet aloqasini tekshirib, sahifani yangilang.')}</p>
          </div>
        )}
        {state.kind === 'ready' && <ParentReportView data={state.data} />}
      </main>
    </div>
  )
}

export function ParentReportView({ data }: { data: ParentResponse }) {
  const r = data.report
  const contact = [data.center.phone, data.center.address].filter(Boolean).join(' · ')
  const grades = r.grades ?? []
  return (
    <>
      <h1>{r.name}</h1>
      <section className="card" aria-labelledby="parent-debt">
        <h2 id="parent-debt">{tr('To\'lov')}</h2>
        {r.debt > 0 ? (
          <>
            <p className="parent-debt text-danger">{tr('Qarz: {0}', { 0: money(r.debt, r.currency) })}</p>
            {(r.debtParts ?? []).map((p) => (
              <p key={p.label} className="muted">
                {p.label}: {money(p.debt, r.currency)}
                {p.months.length ? ` (${p.months.join(', ')})` : ''}
              </p>
            ))}
            {r.link && (
              <a className="btn btn-primary" href={r.link} target="_blank" rel="noopener noreferrer">
                {tr('Onlayn to\'lash')}
              </a>
            )}
          </>
        ) : (
          <p className="parent-debt text-success">
            {tr('Qarz yo\'q')}
            {r.advance > 0 ? ` · ${tr('Oldindan to\'langan: {0}', { 0: money(r.advance, r.currency) })}` : ''}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="parent-attendance">
        <h2 id="parent-attendance">{tr('Davomat (oxirgi 30 kun)')}</h2>
        {r.attendance.present + r.attendance.absent === 0 ? (
          <p className="muted">{tr('Davomat hali yo\'q.')}</p>
        ) : (
          <>
            <p>
              {tr('Keldi: {0} · Kelmadi: {1}', { 0: r.attendance.present, 1: r.attendance.absent })}
              {r.attendance.rate !== null ? ` · ${Math.round(r.attendance.rate)}%` : ''}
            </p>
            <ul className="parent-list">
              {r.attendance.recent.map((a) => (
                <li key={`${a.date}-${a.group}`}>
                  {dm(a.date)} — <span className={a.status === 'absent' ? 'text-danger' : 'text-success'}>{a.status === 'absent' ? tr('Kelmadi') : tr('Keldi')}</span> ({a.group})
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="card" aria-labelledby="parent-grades">
        <h2 id="parent-grades">{tr('Baholar')}</h2>
        {grades.length === 0 ? (
          <p className="muted">{tr('Hali baho qo\'yilmagan.')}</p>
        ) : (
          <ul className="parent-list">
            {grades.map((g) => (
              <li key={`${g.date}-${g.title}`}>
                {dm(g.date)} — {g.title}:{' '}
                <strong>
                  {score(g.score)}/{score(g.maxScore)}
                </strong>{' '}
                ({g.group})
              </li>
            ))}
          </ul>
        )}
      </section>

      {(r.homework ?? []).length > 0 && (
        <section className="card" aria-labelledby="parent-homework">
          <h2 id="parent-homework">{tr('Uy vazifalari')}</h2>
          <ul className="parent-list">
            {(r.homework ?? []).map((h) => (
              <li key={`${h.due}-${h.title}`}>
                <strong>{h.title}</strong> — {tr('muddati {0}', { 0: dm(h.due) })} ({h.group}) ·{' '}
                <span className={h.done ? 'text-success' : 'text-warning'}>{h.done ? tr('bajarildi') : tr('bajarilmagan')}</span>
                {h.note && <span className="muted cell-block">{h.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-labelledby="parent-schedule">
        <h2 id="parent-schedule">{tr('Dars jadvali')}</h2>
        {r.groups.length === 0 ? (
          <p className="muted">{tr('Hozir guruhda emas.')}</p>
        ) : (
          <ul className="parent-list">
            {r.groups.map((g) => (
              <li key={g.name}>
                <strong>{g.name}</strong> — {g.days.map((d) => tr(DAYS[d] ?? d)).join(', ')} {g.startTime}–{g.endTime}
                {g.room ? `, ${g.room}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>
      {contact && <p className="muted parent-contact">{tr('Markaz: {0}', { 0: contact })}</p>}
    </>
  )
}
