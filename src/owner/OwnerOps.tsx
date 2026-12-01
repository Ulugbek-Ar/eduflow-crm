import { useEffect, useState } from 'react'
import { PLANS } from '../constants/plans'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { useConfirm } from '../hooks/useConfirm'
import { useToast } from '../hooks/useToast'
import { tr } from '../i18n'
import { formatDateTimeWith, formatMoney } from '../utils/format'
import type { OwnerBillingRequest, OwnerClientError, TenantsRepository } from './tenants'

const BILLING_METHOD_LABELS: Record<OwnerBillingRequest['method'], string> = {
  click: 'Click',
  payme: 'Payme',
  transfer: tr('Bank o\'tkazmasi'),
  cash: tr('Naqd'),
}

// Sotuvchi paneli: markazlardan kelgan obuna to'lovi so'rovlari (tasdiqlash — tarif va muddat) va xatolar jurnali
export function OwnerOps({ repo, onTenantsChanged }: { repo: TenantsRepository; onTenantsChanged: () => void }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [requests, setRequests] = useState<OwnerBillingRequest[] | null>(null)
  const [errors, setErrors] = useState<OwnerClientError[] | null>(null)
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    repo.billingRequests().then((list) => alive && setRequests(list)).catch(() => alive && setRequests([]))
    repo.errors().then((list) => alive && setErrors(list)).catch(() => alive && setErrors([]))
    return () => {
      alive = false
    }
  }, [repo])

  const resolve = async (request: OwnerBillingRequest, approve: boolean) => {
    const plan = PLANS.find((p) => p.id === request.plan)
    const ok = await confirm({
      title: approve ? tr('To\'lovni tasdiqlash') : tr('So\'rovni rad etish'),
      message: approve
        ? tr('"{0}": {1} tarifi {2} oyga ({3}). Muddat hozirgi tugash sanasidan uzaytiriladi.', { 0: request.organizationName, 1: plan?.name ?? request.plan, 2: request.months, 3: formatMoney((plan?.priceMonthly ?? 0) * request.months, 'UZS') })
        : tr('"{0}" so\'rovi rad etiladi, tarif o\'zgarmaydi.', { 0: request.organizationName }),
      confirmLabel: approve ? tr('Tasdiqlash') : tr('Rad etish'),
      tone: approve ? 'primary' : 'danger',
    })
    if (!ok) return
    try {
      await repo.resolveBillingRequest(request.id, approve)
      setRequests((list) => list?.map((r) => (r.id === request.id ? { ...r, status: approve ? 'confirmed' : 'rejected' } : r)) ?? null)
      toast.success(approve ? tr('Tasdiqlandi: "{0}" muddati uzaytirildi', { 0: request.organizationName }) : tr('So\'rov rad etildi'))
      if (approve) onTenantsChanged()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : tr('Xato'))
    }
  }

  const date = (iso: string) => formatDateTimeWith(iso, 'dd.mm.yyyy')
  const pending = requests?.filter((r) => r.status === 'pending').length ?? 0

  return (
    <>
      <section className="card" aria-labelledby="billing-title">
        <div className="card-head">
          <div>
            <h2 id="billing-title">{tr('Obuna to\'lovlari')}</h2>
            <span className="muted">{requests === null ? tr('Yuklanmoqda...') : tr('{0} ta kutilmoqda', { 0: pending })}</span>
          </div>
        </div>
        {requests && requests.length === 0 && <p className="muted">{tr('Hali so\'rov yo\'q.')}</p>}
        {requests && requests.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{tr('Sana')}</th>
                  <th scope="col">{tr('Markaz')}</th>
                  <th scope="col">{tr('Tarif')}</th>
                  <th scope="col">{tr('Usul')}</th>
                  <th scope="col">{tr('Izoh')}</th>
                  <th scope="col">{tr('Holat')}</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{date(r.createdAt)}</td>
                    <td>
                      <strong>{r.organizationName}</strong>
                      <small className="muted cell-block">{r.requestedBy}</small>
                    </td>
                    <td>
                      {PLANS.find((p) => p.id === r.plan)?.name ?? r.plan} · {tr('{0} oy', { 0: r.months })}
                    </td>
                    <td>{BILLING_METHOD_LABELS[r.method]}</td>
                    <td>{r.note || '—'}</td>
                    <td>
                      {r.status === 'pending' ? (
                        <span className="owner-actions">
                          <Button size="sm" onClick={() => resolve(r, true)}>
                            {tr('Tasdiqlash')}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => resolve(r, false)}>
                            {tr('Rad etish')}
                          </Button>
                        </span>
                      ) : (
                        <Badge tone={r.status === 'confirmed' ? 'paid' : 'cancelled'}>{r.status === 'confirmed' ? tr('Tasdiqlangan') : tr('Rad etilgan')}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="errors-title">
        <div className="card-head">
          <div>
            <h2 id="errors-title">{tr('Xatolar')}</h2>
            <span className="muted">{tr('Markaz xodimlari brauzerida yuz bergan xatolar (oxirgi 30 kun)')}</span>
          </div>
        </div>
        {errors && errors.length === 0 && <p className="muted">{tr('Xato yo\'q.')}</p>}
        {errors && errors.length > 0 && (
          <ul className="owner-errors">
            {errors.map((e) => (
              <li key={e.id}>
                <button type="button" className="link-btn" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                  {e.message}
                </button>
                <small className="muted cell-block">
                  {date(e.createdAt)} · {e.organizationName || '—'} · {e.url} · v{e.version}
                </small>
                {open === e.id && <pre className="owner-stack">{`${e.stack}\n\n${e.userAgent}`}</pre>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
