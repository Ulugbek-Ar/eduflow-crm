// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { makeCustomer, makeTransaction } from '../test/helpers'
import { backupToData, CloudSync, logEvent, remoteChange, setClient, SyncConflictError } from './supabase'

type Call = { op: string; table?: string; args?: unknown }

function fakeClient(calls: Call[], server: Record<string, Array<{ id: string; updated_at: string | null }>> = {}) {
  const ok = Promise.resolve({ error: null, data: null })
  const chain = (table: string) => {
    const builder = {
      // Versiya tekshiruvi: select('id, updated_at').eq(org).in(ids)
      select: () => ({ eq: () => ({ in: (_c: string, ids: string[]) => Promise.resolve({ error: null, data: (server[table] ?? []).filter((r) => ids.includes(r.id)) }) }) }),
      upsert: (rows: unknown, opts: unknown) => {
        calls.push({ op: 'upsert', table, args: { rows, opts } })
        return ok
      },
      delete: () => ({
        eq: (_col: string, org: string) => ({
          in: (_c: string, ids: string[]) => {
            calls.push({ op: 'delete', table, args: { org, ids } })
            return ok
          },
        }),
      }),
    }
    return builder
  }
  return {
    from: chain,
    rpc: (name: string, args: unknown) => {
      calls.push({ op: 'rpc', table: name, args })
      return ok
    },
  } as unknown as SupabaseClient
}

afterEach(() => setClient(null))

describe('Bulut bilan sinxronlash', () => {
  it('faqat farq yuboriladi: yangi/o\'zgargan — upsert, olib tashlangan — savatchaga', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls))
    const sync = new CloudSync('org-1', [])
    const a = makeCustomer({ id: 'a' })
    const b = makeCustomer({ id: 'b' })
    await sync.customers([a, b], [{ ...a, status: 'new' }])
    expect(calls).toHaveLength(2)
    expect(calls[0]).toMatchObject({ op: 'upsert', table: 'customers', args: { opts: { onConflict: 'organization_id,id' } } })
    expect((calls[0].args as { rows: Array<{ id: string; organization_id: string; status: string }> }).rows).toMatchObject([{ id: 'a', organization_id: 'org-1', status: 'new' }])
    expect(calls[1]).toEqual({ op: 'rpc', table: 'trash_move', args: { p_table: 'customers', p_ids: ['b'] } })

    // O'zgarish bo'lmasa — hech narsa yuborilmaydi
    calls.length = 0
    await sync.customers([a], [a])
    expect(calls).toEqual([])
  })

  it("birgalikda sinxronlangan bosqichlardan faqat yangilarini tartib bilan yuboradi", async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls))
    const entry = { id: 'one', from: 'new', to: 'contacted', at: '2026-12-04T10:00:00Z', userId: 'staff', userName: 'A' } as const
    const next = { ...entry, id: 'two', from: 'contacted', to: 'paid' } as const
    const last = { ...entry, id: 'three', from: 'paid', to: 'contacted' } as const
    const customer = makeCustomer({ status: 'contacted', stageHistory: [entry] })
    await new CloudSync('org', []).customers([customer], [{ ...customer, stageHistory: [entry, next, last] }])
    expect(calls[0]).toMatchObject({ args: { rows: [{ stage_history: [next, last] }] } })
  })

  it('savatchadagi yozuv qaytsa — upsert va trash_restore', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls))
    const tx = makeTransaction({ id: 't9' })
    const sync = new CloudSync('org-1', [{ kind: 'transaction', id: 't9', deletedAt: new Date().toISOString(), deletedBy: 'X', item: tx }])
    await sync.transactions([], [tx])
    expect(calls.map((c) => `${c.op}:${c.table}`)).toEqual(['upsert:transactions', 'rpc:trash_restore'])
    // Ikkinchi marta — oddiy upsert (endi savatchada emas)
    calls.length = 0
    await sync.transactions([], [{ ...tx, amount: 1 }])
    expect(calls.map((c) => `${c.op}:${c.table}`)).toEqual(['upsert:transactions'])
  })

  it('v11: guruh va o\'qish savatcha bilan, davomat — noyob kalit bo\'yicha upsert va o\'chirish', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls))
    const sync = new CloudSync('org-1', [])
    const group = { id: 'g1', name: 'IELTS', courseId: 'k1', room: '', days: ['mon' as const], startTime: '09:00', endTime: '10:30', capacity: 12, startDate: '2026-09-01', status: 'active' as const, createdAt: '2026-09-01T00:00:00.000Z' }
    await sync.list('groups', [group], [])
    expect(calls).toEqual([{ op: 'rpc', table: 'trash_move', args: { p_table: 'groups', p_ids: ['g1'] } }])
    calls.length = 0
    const enrollment = { id: 'e1', customerId: 'c1', groupId: 'g1', startDate: '2026-09-01', status: 'active' as const, createdAt: '2026-09-01T00:00:00.000Z' }
    await sync.list('enrollments', [], [enrollment])
    expect(calls[0]).toMatchObject({ op: 'upsert', table: 'enrollments', args: { opts: { onConflict: 'organization_id,id' } } })
    calls.length = 0
    const mark = { id: 'd1', groupId: 'g1', customerId: 'c1', date: '2026-11-06', status: 'present' as const, updatedAt: '2026-11-06T10:00:00.000Z' }
    await sync.list('attendance', [mark], [{ ...mark, status: 'absent' }])
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ op: 'upsert', table: 'attendance', args: { opts: { onConflict: 'organization_id,group_id,customer_id,date' } } })
    calls.length = 0
    await sync.list('attendance', [mark], [])
    expect(calls).toEqual([{ op: 'delete', table: 'attendance', args: { org: 'org-1', ids: ['d1'] } }])
    calls.length = 0
    await sync.list('lessonExceptions', [], [{ id: 'x1', groupId: 'g1', date: '2026-10-01', reason: 'Bayram' }])
    expect(calls[0]).toMatchObject({ op: 'upsert', table: 'lesson_exceptions', args: { opts: { onConflict: 'organization_id,group_id,date' } } })
  })

  it('savatchadan butunlay o\'chirish faqat shu markaz qatorlari', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls))
    await new CloudSync('org-7', []).purge('course', ['k1', 'k2'])
    expect(calls).toEqual([{ op: 'delete', table: 'courses', args: { org: 'org-7', ids: ['k1', 'k2'] } }])
  })

  it('jurnal: ma\'lumot o\'zgarishlari serverda yoziladi, ilova faqat kirish/eksport hodisalarini yuboradi', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls))
    await logEvent('customer.create', 'Aziza')
    await logEvent('data.export', 'Mijozlar — Excel')
    expect(calls).toEqual([{ op: 'rpc', table: 'log_event', args: { p_action: 'data.export', p_summary: 'Mijozlar — Excel', p_entity: null } }])
  })
})

describe('Sahifalab o\'qish (Supabase 1000 qator cheklovi)', () => {
  const rows = Array.from({ length: 2345 }, (_, i) => ({ id: `r${i}` }))
  // Server har javobda ko'pi bilan `cap` qator beradi (Max rows), count — jami soni
  const pager = (cap: number, withCount = true) => (from: number, to: number) =>
    Promise.resolve({ data: rows.slice(from, Math.min(to + 1, from + cap)), error: null, count: withCount ? rows.length : null })

  it('hamma qator keladi — 1000 dan ko\'p bo\'lsa ham', async () => {
    const { fetchAll } = await import('./supabase')
    const result = await fetchAll(pager(1000))
    expect(result.error).toBeNull()
    expect(result.data).toHaveLength(2345)
    expect(result.data.at(-1)).toEqual({ id: 'r2344' })
  })

  it('server sahifani kichikroq kessa ham (max_rows = 500) — count bo\'yicha davom etadi', async () => {
    const { fetchAll } = await import('./supabase')
    const result = await fetchAll(pager(500))
    expect(result.data).toHaveLength(2345)
    expect(new Set(result.data.map((r) => r.id)).size).toBe(2345)
  })

  it('count bo\'lmasa — to\'lmagan sahifada to\'xtaydi; xato qaytariladi', async () => {
    const { fetchAll } = await import('./supabase')
    expect((await fetchAll(pager(1000, false))).data).toHaveLength(2345)
    const failing = await fetchAll(() => Promise.resolve({ data: null, error: { message: 'boom' } }))
    expect(failing.error).toEqual({ message: 'boom' })
  })
})

describe('Katta o\'chirishlar bo\'laklab', () => {
  it('savatchani bo\'shatish: id\'lar 150 tadan (URL juda uzun bo\'lmasin)', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls))
    const sync = new CloudSync('org-1', [])
    const ids = Array.from({ length: 400 }, (_, i) => `c${i}`)
    await sync.purge('customer', ids)
    const deletes = calls.filter((c) => c.op === 'delete')
    expect(deletes.map((c) => (c.args as { ids: string[] }).ids.length)).toEqual([150, 150, 100])
    expect(deletes.flatMap((c) => (c.args as { ids: string[] }).ids)).toEqual(ids)
  })
})

describe('createId', () => {
  it('10 000 ta id bir zumda — hammasi noyob', async () => {
    const { createId } = await import('../utils/format')
    const ids = new Set(Array.from({ length: 10_000 }, () => createId('c')))
    expect(ids.size).toBe(10_000)
  })
})

describe('B-04: konflikt (lost update)', () => {
  it('boshqa xodim serverda o\'zgartirgan yozuv ustidan yozilmaydi — SyncConflictError; qolganlari yoziladi', async () => {
    const calls: Call[] = []
    const a = makeCustomer({ id: 'a', updatedAt: '2026-11-20T10:00:00.000Z' })
    const b = makeCustomer({ id: 'b', updatedAt: '2026-11-20T10:00:00.000Z' })
    setClient(fakeClient(calls, { customers: [{ id: 'a', updated_at: '2026-11-20T10:05:00+00:00' }, { id: 'b', updated_at: '2026-11-20T10:00:00+00:00' }] }))
    const sync = new CloudSync('org-1', [])
    const error = await sync.customers([a, b], [{ ...a, name: 'Eski holatdan' }, { ...b, name: 'Yangi' }]).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(SyncConflictError)
    expect((error as SyncConflictError).ids).toEqual(['a'])
    const upserts = calls.filter((c) => c.op === 'upsert').flatMap((c) => (c.args as { rows: Array<{ id: string }> }).rows.map((r) => r.id))
    expect(upserts).toEqual(['b'])
  })

  it('o\'z yozuvimizdan keyin trigger o\'zgartirgan versiya eslab qolinadi — keyingi tahrir konflikt emas', async () => {
    const calls: Call[] = []
    const server = { customers: [{ id: 'a', updated_at: '2026-11-20T10:00:00+00:00' }] }
    const client = fakeClient(calls, server)
    const upsert = client.from('customers').upsert
    // Trigger taqlidi: yozilgach server updated_at ni o'zi qo'yadi
    ;(client as unknown as { from: (t: string) => unknown }).from = ((orig) => (t: string) => {
      const b = orig(t) as { upsert: typeof upsert }
      const raw = b.upsert
      b.upsert = ((rows: unknown, opts: unknown) => { server.customers[0].updated_at = '2026-11-20T11:00:00.123+00:00'; return raw(rows as never, opts as never) }) as typeof upsert
      return b
    })((client as unknown as { from: (t: string) => unknown }).from)
    setClient(client)
    const sync = new CloudSync('org-1', [])
    const a = makeCustomer({ id: 'a', updatedAt: '2026-11-20T10:00:00.000Z' })
    const a2 = { ...a, name: 'Bir', updatedAt: '2026-11-20T11:00:00.000Z' }
    await sync.customers([a], [a2])
    await expect(sync.customers([a2], [{ ...a2, name: 'Ikki' }])).resolves.toBeUndefined()
    server.customers[0].updated_at = '2026-11-20T12:00:00+00:00'
    await expect(sync.customers([a2], [{ ...a2, name: 'Uch' }])).rejects.toBeInstanceOf(SyncConflictError)
  })
})

describe('Realtime: jadval o\'zgarishi -> ilova ro\'yxati', () => {
  const row = { id: 'c1', organization_id: 'org-1', name: 'Aziza', phone: '+998 90 123 45 67', course: 'IELTS', status: 'new', source: 'instagram', created_at: '2026-11-01T10:00:00Z' }
  it('yangi/o\'zgargan qator — upsert; savatchaga o\'tgan — removeId; sinov (is_test) to\'lovi — removeId', () => {
    expect(remoteChange('org-1', 'customers', 'INSERT', row, null)).toMatchObject({ key: 'customers', upsert: { id: 'c1', name: 'Aziza' } })
    expect(remoteChange('org-1', 'customers', 'UPDATE', { ...row, deleted_at: '2026-11-02T00:00:00Z' }, null)).toEqual({ key: 'customers', removeId: 'c1' })
    const tx = { id: 't1', organization_id: 'org-1', type: 'income', amount: 100, method: 'card', category: 'course_fee', note: '', status: 'paid', date: '2026-11-01T10:00:00Z', provider: 'payme', is_test: true }
    expect(remoteChange('org-1', 'transactions', 'UPDATE', tx, null)).toEqual({ key: 'transactions', removeId: 't1' })
  })

  it('davomat o\'chirildi — removeId; boshqa markaz qatori va noma\'lum jadval — e\'tiborsiz', () => {
    expect(remoteChange('org-1', 'attendance', 'DELETE', null, { id: 'a1', organization_id: 'org-1' })).toEqual({ key: 'attendance', removeId: 'a1' })
    expect(remoteChange('org-1', 'attendance', 'DELETE', null, { id: 'a1', organization_id: 'org-2' })).toBeNull()
    expect(remoteChange('org-1', 'attendance', 'DELETE', null, { id: 'a1' })).toBeNull()
    expect(remoteChange('org-1', 'customers', 'INSERT', { ...row, organization_id: 'org-2' }, null)).toBeNull()
    expect(remoteChange('org-1', 'audit_log', 'INSERT', row, null)).toBeNull()
  })
})

describe('Kunlik zaxira (server) -> JSON zaxira', () => {
  it('jadval qatorlari ilova ma\'lumotiga: savatchadagilar va sinov to\'lovlari tushiriladi, sozlamalar tekshiriladi', () => {
    const customer = { id: 'c1', organization_id: 'o', name: 'Aziza', phone: '+998 90 123 45 67', course: 'IELTS', status: 'paid', source: 'instagram', created_at: '2026-11-01T10:00:00Z' }
    const tx = { id: 't1', organization_id: 'o', type: 'income', amount: 650000, method: 'card', category: 'course_fee', note: '', status: 'paid', date: '2026-11-02T10:00:00Z', customer_id: 'c1' }
    const data = backupToData({
      format: 1,
      settings: { orgName: 'Bilim' },
      customers: [customer, { ...customer, id: 'c2', deleted_at: '2026-11-03T00:00:00Z' }],
      transactions: [tx, { ...tx, id: 't2', is_test: true }],
      attendance: [],
    })
    expect(data.customers.map((c) => c.id)).toEqual(['c1'])
    expect(data.transactions.map((t) => t.id)).toEqual(['t1'])
    expect(data.settings.orgName).toBe('Bilim')
    expect(data.groups).toEqual([])
    expect(backupToData(null).customers).toEqual([])
  })
})

describe('Imtihonlar: optimistik qulf (bulut)', () => {
  const exam = { id: 'ex1', groupId: 'g1', title: 'Test', date: '2026-11-20', maxScore: 100, scores: { c1: 80 }, createdAt: '2026-11-20T08:00:00.000Z', updatedAt: '2026-11-20T09:00:00.000Z' }

  it('boshqa xodim shu imtihonni o\'zgartirgan — ustidan yozilmaydi (SyncConflictError)', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls, { exams: [{ id: 'ex1', updated_at: '2026-11-20T09:30:00.000Z' }] }))
    const sync = new CloudSync('org-1', [])
    await expect(sync.list('exams', [exam], [{ ...exam, scores: { c1: 90 } }])).rejects.toBeInstanceOf(SyncConflictError)
    expect(calls.filter((c) => c.op === 'upsert')).toEqual([])
  })

  it('o\'zimiz yaratgan imtihonni keyin tahrirlash — konflikt emas (server versiyasi eslab qolinadi)', async () => {
    const calls: Call[] = []
    setClient(fakeClient(calls, { exams: [{ id: 'ex1', updated_at: '2026-11-20T10:00:00.000Z' }] }))
    const sync = new CloudSync('org-1', [])
    await sync.list('exams', [], [exam])
    await sync.list('exams', [exam], [{ ...exam, scores: { c1: 95 } }])
    expect(calls.filter((c) => c.op === 'upsert')).toHaveLength(2)
  })
})
