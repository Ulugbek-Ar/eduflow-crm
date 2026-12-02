import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { APP_NAME } from '../constants/app'
import { BrandMark } from '../components/ui/BrandMark'
import { LanguageSwitch } from '../components/ui/LanguageSwitch'
import { cloudConfig } from '../data/config'
import { tr } from '../i18n'
import { routeHref } from '../router'
import './landing.css'

export interface VerifiedCertificate {
  organization_name: string
  student_name: string
  course_name: string
  group_name: string
  start_date: string | null
  end_date: string | null
  issued_at: string
  revoked: boolean
}

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'found'; cert: VerifiedCertificate } | { kind: 'missing' } | { kind: 'error' }

const CODE = /^[0-9A-F]{10}$/
const dmy = (iso: string | null) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '—')

// Sertifikatni tekshirish (/verify?c=KOD): kirishsiz; markaz bergan sertifikat ro'yxatda bormi va bekor qilinmaganmi
export function VerifyPage() {
  const [code, setCode] = useState(() => (new URLSearchParams(window.location.search).get('c') ?? '').trim().toUpperCase())
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [query, setQuery] = useState(code)

  useEffect(() => {
    document.title = `${tr('Sertifikatni tekshirish')} · ${APP_NAME}`
  }, [])

  useEffect(() => {
    const config = cloudConfig()
    let alive = true
    const done = (next: State) => alive && setState(next)
    if (!query) return
    if (!config || !CODE.test(query)) {
      queueMicrotask(() => done({ kind: 'missing' }))
    } else {
      queueMicrotask(() => done({ kind: 'loading' }))
      fetch(`${config.url}/rest/v1/rpc/verify_certificate`, {
        method: 'POST',
        headers: { apikey: config.anonKey, Authorization: `Bearer ${config.anonKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_code: query }),
      })
        .then(async (res) => {
          if (!res.ok) return done({ kind: 'error' })
          const rows = (await res.json()) as VerifiedCertificate[]
          done(rows[0] ? { kind: 'found', cert: rows[0] } : { kind: 'missing' })
        })
        .catch(() => done({ kind: 'error' }))
    }
    return () => {
      alive = false
    }
  }, [query])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = code.trim().toUpperCase()
    window.history.replaceState(null, '', `${routeHref('verify')}?c=${next}`)
    setQuery(next)
  }

  return (
    <div className="lp parent">
      <header className="lp-header">
        <a className="lp-brand" href={routeHref('landing')}>
          <span className="logo-mark" aria-hidden="true">
            <BrandMark />
          </span>
          <strong>{APP_NAME}</strong>
        </a>
        <LanguageSwitch />
      </header>
      <main className="parent-main">
        <h1>{tr('Sertifikatni tekshirish')}</h1>
        <form className="card verify-form" onSubmit={submit}>
          <label htmlFor="verify-code">{tr('Sertifikatdagi tekshirish kodi (10 belgi)')}</label>
          <div className="verify-row">
            <input id="verify-code" className="input" value={code} maxLength={10} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A1B2C3D4E5" autoComplete="off" />
            <button type="submit" className="btn btn-primary">
              {tr('Tekshirish')}
            </button>
          </div>
        </form>
        {state.kind === 'loading' && <p className="muted">{tr('Tekshirilmoqda...')}</p>}
        {state.kind === 'missing' && (
          <p className="notice notice-error" role="alert">
            {tr('Bunday sertifikat topilmadi. Kodni tekshiring.')}
          </p>
        )}
        {state.kind === 'error' && (
          <p className="notice notice-warning" role="alert">
            {tr('Tekshirib bo\'lmadi. Internetni tekshirib, qayta urinib ko\'ring.')}
          </p>
        )}
        {state.kind === 'found' && <VerifiedView cert={state.cert} />}
      </main>
    </div>
  )
}

export function VerifiedView({ cert }: { cert: VerifiedCertificate }) {
  return (
    <section className="card" aria-label={tr('Tekshiruv natijasi')}>
      <p className={cert.revoked ? 'notice notice-error' : 'notice notice-success'} role="status">
        {cert.revoked ? tr('Sertifikat bekor qilingan') : tr('Sertifikat haqiqiy')}
      </p>
      <dl className="detail-list">
        <div>
          <dt>{tr('O\'quvchi')}</dt>
          <dd>
            <strong>{cert.student_name}</strong>
          </dd>
        </div>
        <div>
          <dt>{tr('Kurs')}</dt>
          <dd>
            {cert.course_name}
            {cert.group_name ? ` (${cert.group_name})` : ''}
          </dd>
        </div>
        <div>
          <dt>{tr('O\'quv markazi')}</dt>
          <dd>{cert.organization_name}</dd>
        </div>
        <div>
          <dt>{tr('O\'qish muddati')}</dt>
          <dd>
            {dmy(cert.start_date)} — {dmy(cert.end_date)}
          </dd>
        </div>
        <div>
          <dt>{tr('Berilgan sana')}</dt>
          <dd>{dmy(cert.issued_at.slice(0, 10))}</dd>
        </div>
      </dl>
    </section>
  )
}
