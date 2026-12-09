// Edge Function "billing-payme": markazlar obunani platformaning Payme kassasi orqali to'laydi (Sozlamalar -> Tarif).
// Payme kabinetida endpoint: https://<loyiha>.supabase.co/functions/v1/billing-payme
// Hisob: ac.student = "b<buyurtma id>" (billing_requests, method = 'payme'). Summa buyurtmadagiga aynan teng bo'lishi shart.
// Kalit — Supabase secrets: BILLING_PAYME_KEY (va ixtiyoriy BILLING_PAYME_TEST_KEY); ilovada hech qachon yo'q.
// Deploy: supabase functions deploy billing-payme --no-verify-jwt
import { handlePayme } from '../_shared/payme.ts'
import type { PaymeConfig } from '../_shared/payme.ts'
import type { PaymentStore, PaymentTx } from '../_shared/payments.ts'
import { json, serviceClient } from '../_shared/supabase.ts'
import type { SupabaseClient } from '../_shared/supabase.ts'

type Row = Record<string, unknown>
const ORDER = /^b(\d{1,18})$/

function toTx(r: Row): PaymentTx {
  return {
    provider: 'payme',
    providerId: String(r.provider_id),
    id: `bp${String(r.num)}`,
    num: Number(r.num),
    customerId: `b${String(r.order_id)}`,
    amount: Number(r.amount),
    state: Number(r.state) as PaymentTx['state'],
    createTime: Number(r.create_time),
    performTime: r.perform_time === null ? null : Number(r.perform_time),
    cancelTime: r.cancel_time === null ? null : Number(r.cancel_time),
    reason: r.reason === null ? null : Number(r.reason),
    account: { student: `b${String(r.order_id)}` },
    isTest: r.is_test === true,
  }
}

function billingStore(sb: SupabaseClient): PaymentStore & { order: (id: string) => Promise<{ amount: number; name: string } | null> } {
  const rpc = async (fn: string, args: Row): Promise<PaymentTx> => {
    const { data, error } = await sb.rpc(fn, args)
    if (error) throw new Error(error.message)
    const [row] = (data ?? []) as Row[]
    if (!row) throw new Error(`${fn}: natija yo'q`)
    return toTx(row)
  }
  // To'lanmagan Payme buyurtmasi
  const order = async (accountId: string) => {
    const match = ORDER.exec(accountId)
    if (!match) return null
    const { data } = await sb
      .from('billing_requests')
      .select('amount, status, method, organizations(name)')
      .eq('id', Number(match[1]))
      .maybeSingle()
    if (!data || data.method !== 'payme' || data.status !== 'pending') return null
    const org = (data as Row).organizations as Row | null
    return { amount: Number(data.amount), name: String(org?.name ?? '') }
  }
  return {
    order,
    findCustomer: async (ref) => {
      const id = ref.customerId ?? ''
      const found = await order(id)
      return found ? { id, name: found.name } : null
    },
    get: async (providerId) => {
      const { data } = await sb.from('billing_payme_tx').select('*').eq('provider_id', providerId).maybeSingle()
      return data ? toTx(data as Row) : null
    },
    create: (input) =>
      rpc('billing_tx_create', {
        p_provider_id: input.providerId,
        p_order: Number(ORDER.exec(input.customerId ?? '')?.[1] ?? 0),
        p_amount: input.amount,
        p_time: input.createTime,
        p_is_test: input.isTest ?? false,
      }),
    perform: (providerId, now) => rpc('billing_tx_perform', { p_provider_id: providerId, p_time: now }),
    cancel: (providerId, reason, now, scope) => rpc(scope === 'pending' ? 'billing_tx_cancel_pending' : 'billing_tx_cancel', { p_provider_id: providerId, p_reason: reason, p_time: now }),
    statement: async (from, to) => {
      const { data, error } = await sb.from('billing_payme_tx').select('*').gte('create_time', from).lte('create_time', to).order('create_time')
      if (error) throw new Error(error.message)
      return ((data ?? []) as Row[]).map(toTx)
    },
  }
}

Deno.serve(async (req) => {
  const body: unknown = await req.json().catch(() => null)
  const key = Deno.env.get('BILLING_PAYME_KEY') ?? ''
  const testKey = Deno.env.get('BILLING_PAYME_TEST_KEY') ?? ''
  const config: PaymeConfig | null = key ? { key, ...(testKey ? { testKey } : {}) } : null
  const store = billingStore(serviceClient())
  const response = await handlePayme(body, {
    authorization: req.headers.get('Authorization'),
    config,
    store,
    now: Date.now(),
    expectedAmount: async (accountId) => (await store.order(accountId))?.amount ?? null,
  })
  // Payme protokoli: xato ham HTTP 200 bilan, JSON-RPC javobida
  return json(200, response, { 'Cache-Control': 'no-store' })
})
