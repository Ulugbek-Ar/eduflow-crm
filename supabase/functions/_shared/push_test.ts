import { createClient } from 'npm:@supabase/supabase-js@2.118.0'
import { paymentStore } from './supabase.ts'
import { notifyOrg } from './push.ts'

// PostgREST javoblari sun'iy. Tashqi push xizmatiga xabar yuborilmaydi.
Deno.env.set('VAPID_PUBLIC_KEY', 'local-test')
Deno.env.set('VAPID_PRIVATE_KEY', 'local-test')

for (const [branches, allowed] of [
  [['f1', 'f1'], ['all', 'east']],
  [['f1', 'f2'], ['all']],
  [[null, null], ['all']],
  [['f1'], ['all']], // to'lov qismlaridan biri topilmadi
] as const) {
  Deno.test('push oluvchilar: ' + JSON.stringify(branches), async () => {
    const staff = [{ id: 'all', branch_id: null }, { id: 'east', branch_id: 'f1' }, { id: 'west', branch_id: 'f2' }]
    let recipients = ''
    const sb = createClient('http://localhost', 'test-only', { global: { fetch: (input) => {
      const url = new URL(String(input))
      let data: unknown
      if (url.pathname.endsWith('/profiles')) data = staff
      else if (url.pathname.endsWith('/transactions')) data = branches.map(branch_id => ({ branch_id }))
      else if (url.pathname.endsWith('/push_subscriptions')) {
        recipients = url.searchParams.get('user_id') ?? ''
        data = []
      } else throw new Error(url.pathname)
      return Promise.resolve(Response.json(data))
    } } })
    await notifyOrg(sb, 'org', { title: '', body: '', url: '/app' }, ['cashier'], ['t1', 't2'])
    if (recipients !== 'in.(' + allowed.join(',') + ')') throw new Error('Oluvchilar: ' + recipients)
  })
}

Deno.test('parallel tasdiqlarda faqat bitta push yuborish boshlanadi', async () => {
  const pending = { id: 'p1', provider: 'click', provider_id: '1', state: 1, customer_id: null, amount: 100000 }
  let completions = 0
  let notifications = 0
  const sb = createClient('http://localhost', 'test-only', { global: { fetch: async (input) => {
    const path = new URL(String(input)).pathname
    if (path.endsWith('/pay_tx_get')) return Response.json([pending])
    if (path.endsWith('/pay_tx_complete')) {
      completions++
      return Response.json({ payment: { ...pending, state: 2 }, changed: completions === 1 })
    }
    if (path.endsWith('/profiles')) {
      notifications++
      return Response.json([])
    }
    throw new Error(path)
  } } })
  const store = paymentStore(sb, 'org', 'click', 'Click')
  const results = await Promise.all([store.perform('1', 10), store.perform('1', 10)])
  if (notifications !== 1 || results.filter(tx => tx.alreadyPerformed).length !== 1) {
    throw new Error('Ikki tasdiq uchun bitta push va bitta takroriy javob kutilgan')
  }
})
