import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { can as roleCan } from '../../auth/permissions'
import { PLANS } from '../../constants/plans'
import type { BillingMethod, BillingRequest } from '../../data/supabase'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { getLang, tr } from '../../i18n'
import { routeHref } from '../../router'
import { billingCheckoutUrl } from '../../utils/paymentLinks'
import { formatDateWith, formatNumber } from '../../utils/format'
import { useDashboard } from '../../context/useDashboard'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'

const DETAILS = (import.meta.env.VITE_BILLING_DETAILS ?? '').trim()
const PAYME_MERCHANT = (import.meta.env.VITE_BILLING_PAYME_MERCHANT ?? '').trim()

const METHODS: Array<{ value: BillingMethod; label: string }> = [
  { value: 'click', label: 'Click' },
  { value: 'payme', label: 'Payme' },
  { value: 'transfer', label: tr('Bank o\'tkazmasi') },
  { value: 'cash', label: tr('Naqd') },
]
const MONTHS = [1, 3, 6, 12]

// Bulut: markaz administratori obunani to'laydi va "To'lov qildim" deb yuboradi — sotuvchi panelida tasdiqlangach tarif
// va muddat o'zi yangilanadi. Tarif muddati tugagan (faqat o'qish) bo'lsa ham ishlaydi
export function BillingRequestForm() {
  const { cloud, user, subscription } = useAuth()
  const { settings } = useDashboard()
  const toast = useToast()
  const paidPlans = PLANS.filter((p) => p.id !== 'trial')
  const [plan, setPlan] = useState<'standard' | 'pro'>(subscription.plan === 'pro' ? 'pro' : 'standard')
  const [months, setMonths] = useState(1)
  const [method, setMethod] = useState<BillingMethod>('click')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [requests, setRequests] = useState<BillingRequest[] | null>(null)
  const [hidden, setHidden] = useState(false)
  const list = cloud?.billingRequests
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!list) return
    let alive = true
    list()
      .then((rows) => alive && setRequests(rows))
      // Server hali yangilanmagan yoki ruxsat yo'q — bo'lim ko'rinmaydi
      .catch(() => alive && setHidden(true))
    return () => {
      alive = false
    }
  }, [list, attempt])

  if (!cloud || hidden || !roleCan(user?.role, 'settings.manage')) return null
  // Tugallanmagan Payme buyurtmasi "ko'rib chiqilmoqda" emas (to'lanmagan bo'lishi mumkin)
  const pending = requests?.find((r) => r.status === 'pending' && r.method !== 'payme')
  const price = (paidPlans.find((p) => p.id === plan)?.priceMonthly ?? 0) * months

  const payOnline = async () => {
    setBusy(true)
    try {
      const order = await cloud.createBillingOrder(plan, months)
      window.location.assign(billingCheckoutUrl(PAYME_MERCHANT, order.id, order.amount, getLang(), `${window.location.origin}${routeHref('app')}#settings`))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : tr('Tarmoq xatosi. Qayta urinib ko\'ring.'))
      setBusy(false)
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    const result = await cloud.requestPayment({ plan, months, method, note: note.trim() })
    setBusy(false)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(tr('So\'rov yuborildi. Sotuvchi to\'lovni tekshirib, tarifni yangilaydi.'))
    setNote('')
    setAttempt((n) => n + 1)
  }

  return (
    <section className="billing" aria-labelledby="billing-title">
      <h3 id="billing-title">{tr('Obunani to\'lash')}</h3>
      {DETAILS ? (
        <p className="notice notice-info">
          {tr('To\'lov rekvizitlari:')} <strong>{DETAILS}</strong>
        </p>
      ) : (
        <p className="muted">{tr('To\'lov rekvizitlarini sotuvchidan so\'rang (Yordam → Bog\'lanish).')}</p>
      )}
      {pending ? (
        <p className="notice notice-warning" role="status">
          {tr('So\'rovingiz ko\'rib chiqilmoqda: {0}, {1} oy ({2}).', {
            0: PLANS.find((p) => p.id === pending.plan)?.name ?? pending.plan,
            1: pending.months,
            2: formatDateWith(pending.createdAt, settings.dateFormat),
          })}
        </p>
      ) : (
        <form className="form billing-form" onSubmit={submit}>
          <Select
            label={tr('Tarif')}
            value={plan}
            onChange={(e) => setPlan(e.target.value as 'standard' | 'pro')}
            options={paidPlans.map((p) => ({ value: p.id, label: `${p.name} — ${tr('{0} so\'m / oy', { 0: formatNumber(p.priceMonthly ?? 0) })}` }))}
          />
          <Select label={tr('Muddat')} value={String(months)} onChange={(e) => setMonths(Number(e.target.value))} options={MONTHS.map((m) => ({ value: String(m), label: tr('{0} oy', { 0: m }) }))} />
          <Select label={tr('To\'lov usuli')} value={method} onChange={(e) => setMethod(e.target.value as BillingMethod)} options={METHODS} />
          <Input label={tr('Izoh (ixtiyoriy)')} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder={tr('Masalan: chek raqami yoki to\'lovchi ismi')} />
          <p className="muted billing-total">{tr('Jami: {0} so\'m', { 0: formatNumber(price) })}</p>
          {PAYME_MERCHANT && (
            <Button type="button" disabled={busy} onClick={() => void payOnline()}>
              {tr('Payme orqali to\'lash')}
            </Button>
          )}
          <Button type="submit" variant={PAYME_MERCHANT ? 'ghost' : 'primary'} disabled={busy}>
            {busy ? tr('Yuborilmoqda...') : tr('To\'lov qildim')}
          </Button>
        </form>
      )}
      {requests && requests.some((r) => r.status !== 'pending') && (
        <ul className="billing-history">
          {requests
            .filter((r) => r.status !== 'pending')
            .slice(0, 3)
            .map((r) => (
              <li key={r.id}>
                {formatDateWith(r.createdAt, settings.dateFormat)} · {PLANS.find((p) => p.id === r.plan)?.name ?? r.plan}, {tr('{0} oy', { 0: r.months })}{' '}
                <Badge tone={r.status === 'confirmed' ? 'paid' : 'cancelled'}>{r.status === 'confirmed' ? tr('Tasdiqlangan') : tr('Rad etilgan')}</Badge>
              </li>
            ))}
        </ul>
      )}
    </section>
  )
}
