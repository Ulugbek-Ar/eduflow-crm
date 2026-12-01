// Edge Function "parent": ota-onalar veb-kabineti (faqat o'qish). GET ?t=<token> — parent_links orqali o'quvchi topiladi,
// hisobot ilova va bot bilan bir xil hisoblanadi (engine.customerReports): qarz (onlayn to'lov havolasi bilan),
// oxirgi 30 kun davomati, baholar, guruhlar jadvali. Markaz to'xtatilgan bo'lsa ham ma'lumot ko'rsatiladi.
// Deploy: supabase functions deploy parent --no-verify-jwt
import { loadReports } from '../_shared/bot.ts'
import { cors, json, serviceClient } from '../_shared/supabase.ts'

const TOKEN = /^[0-9a-f]{48}$/

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'GET') return json(405, { error: 'method' })
  const url = new URL(req.url)
  const token = url.searchParams.get('t') ?? ''
  const lang = url.searchParams.get('lang') === 'ru' ? 'ru' : 'uz'
  if (!TOKEN.test(token)) return json(404, { error: 'not_found' })
  const sb = serviceClient()
  const { data: link } = await sb.from('parent_links').select('organization_id, customer_id').eq('token', token).maybeSingle()
  if (!link) return json(404, { error: 'not_found' })
  const org = String(link.organization_id)
  const { data: orgRow } = await sb.from('organizations').select('name, settings').eq('id', org).maybeSingle()
  const settings = (orgRow?.settings ?? {}) as Record<string, unknown>
  const [report] = await loadReports(sb, org, settings, [String(link.customer_id)], lang).catch(() => [])
  if (!report) return json(404, { error: 'not_found' })
  return json(200, {
    center: {
      name: String(orgRow?.name ?? ''),
      phone: typeof settings.phone === 'string' ? settings.phone : '',
      address: typeof settings.address === 'string' ? settings.address : '',
    },
    report,
  }, { ...cors, 'Cache-Control': 'no-store' })
})
