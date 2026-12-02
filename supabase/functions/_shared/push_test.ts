import { createClient } from 'npm:@supabase/supabase-js@2.118.0'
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
