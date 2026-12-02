// Faqat Edge Function'lar (Deno): markaz xodimlariga push-bildirishnoma (Web Push). Kalitlar — Supabase secrets:
// VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:…). Berilmagan bo'lsa — jim o'tkaziladi (xabar ixtiyoriy).
import type { PaymentStore } from './payments.ts'
import type { SupabaseClient } from './supabase.ts'
import { sendWebPush } from './webpush.ts'

type Row = Record<string, unknown>

export interface PushMessage {
  title: string
  body: string
  // Bosilganda ochiladigan sahifa (ilova ichida)
  url: string
}

function vapid() {
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
  if (!publicKey || !privateKey) return null
  return { publicKey, privateKey, subject: Deno.env.get('VAPID_SUBJECT') || 'mailto:support@example.com' }
}

// roles — qaysi xodimlarga (masalan, to'lovlarni ko'radiganlar)
export async function notifyOrg(
  sb: SupabaseClient,
  org: string,
  message: PushMessage,
  roles: readonly string[],
  transactionIds: readonly string[],
): Promise<number> {
  const keys = vapid()
  if (!keys) return 0
  // To'liq summa faqat barcha qismlarni ko'ra oladigan xodimlarga yuboriladi.
  const { data: parts } = transactionIds.length
    ? await sb.from('transactions').select('branch_id').eq('organization_id', org).in('id', transactionIds)
    : { data: null }
  const firstBranch = parts?.[0]?.branch_id
  const sharedBranch = firstBranch && parts?.length === transactionIds.length && parts.every((part) => part.branch_id === firstBranch)
    ? firstBranch : null
  const { data: staff } = await sb.from('profiles').select('id, branch_id').eq('organization_id', org).eq('status', 'active').in('role', [...roles])
  const ids = ((staff ?? []) as Row[])
    .filter((user) => user.branch_id === null || user.branch_id === sharedBranch)
    .map((r) => String(r.id))
  if (!ids.length) return 0
  const { data: subs } = await sb.from('push_subscriptions').select('endpoint, p256dh, auth').eq('organization_id', org).in('user_id', ids)
  let sent = 0
  for (const sub of (subs ?? []) as Row[]) {
    const result = await sendWebPush({ endpoint: String(sub.endpoint), p256dh: String(sub.p256dh), auth: String(sub.auth) }, message, keys)
    if (result === 'sent') sent++
    // Eskirgan obuna (ilova o'chirilgan, ruxsat qaytarilgan) — o'chiriladi
    if (result === 'gone') await sb.from('push_subscriptions').delete().eq('endpoint', String(sub.endpoint))
  }
  return sent
}

const PAYMENT_ROLES = ['admin', 'manager', 'cashier']

// Onlayn to'lov bajarilganda (birinchi marta, sinov emas) — kassani ko'radigan xodimlarga xabar
export function withPaymentPush(sb: SupabaseClient, org: string, label: string, store: PaymentStore): PaymentStore {
  return {
    ...store,
    perform: async (providerId, now) => {
      const before = await store.get(providerId)
      const tx = await store.perform(providerId, now)
      if (before?.state === 1 && tx.state === 2 && !tx.isTest) {
        const som = Math.round(tx.amount / 100).toLocaleString('ru-RU').replace(/,/g, ' ')
        let name = ''
        if (tx.customerId) {
          const { data } = await sb.from('customers').select('name').eq('organization_id', org).eq('id', tx.customerId).maybeSingle()
          name = String((data as Row | null)?.name ?? '')
        }
        await notifyOrg(sb, org, { title: `To'lov qabul qilindi (${label})`, body: `${name ? `${name} — ` : ''}${som} so'm`, url: '/app#finance' }, PAYMENT_ROLES, tx.transactionIds ?? []).catch(() => 0)
      }
      return tx
    },
  }
}
