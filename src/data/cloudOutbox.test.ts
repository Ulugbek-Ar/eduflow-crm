// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { createEmptyData } from '../services/storage.service'
import { makeCustomer } from '../test/helpers'
import { buildOutbox, loadOutbox, outboxKey, rebaseOutbox, saveOutbox } from './cloudOutbox'

afterEach(() => localStorage.clear())

const KEY = outboxKey('org-1', 'u-1')

describe('Bulut: yuborilmagan o\'zgarishlar brauzerda (offline outbox)', () => {
  it('faqat farq saqlanadi va keyingi kirishda serverdagi yangi holat ustiga qo\'yiladi', () => {
    const a = makeCustomer({ id: 'a', name: 'Ali', updatedAt: '2026-11-01T00:00:00.000Z' })
    const b = makeCustomer({ id: 'b', name: 'Bobur' })
    const synced = { ...createEmptyData(), customers: [a, b] }
    const latest = { ...synced, customers: [{ ...a, name: 'Ali Valiyev' }, makeCustomer({ id: 'n', name: 'Yangi' })] }
    const outbox = buildOutbox(synced, latest)
    expect(outbox?.lists.customers).toMatchObject({ upserts: [{ id: 'a' }, { id: 'n' }], removedIds: ['b'], base: [{ id: 'a' }, { id: 'b' }] })
    expect(saveOutbox(KEY, outbox)).toBe(true)

    // Shu orada boshqa xodim yangi mijoz qo'shgan
    const other = makeCustomer({ id: 'x', name: 'Boshqa' })
    const server = { ...createEmptyData(), customers: [a, b, other] }
    const rebased = rebaseOutbox(server, loadOutbox(KEY)!)
    expect(rebased.data.customers.map((c) => c.name)).toEqual(['Ali Valiyev', 'Boshqa', 'Yangi'])
    // Yuborish uchun "oldingi" holat — o'zgarishdan oldingi ko'rinish (optimistik qulf)
    expect(rebased.synced.customers.map((c) => c.name)).toEqual(['Ali', 'Bobur', 'Boshqa'])
    expect(rebased.restored).toBe(3)
    expect(rebased.skipped).toBe(0)
  })

  it('boshqa xodim o\'chirgan yozuvga kiritilgan o\'zgarish qayta tiklanmaydi', () => {
    const a = makeCustomer({ id: 'a', name: 'Ali' })
    const synced = { ...createEmptyData(), customers: [a] }
    const outbox = buildOutbox(synced, { ...synced, customers: [{ ...a, name: 'Ali 2' }] })!
    const rebased = rebaseOutbox(createEmptyData(), outbox)
    expect(rebased.data.customers).toEqual([])
    expect(rebased.skipped).toBe(1)
  })

  it('sozlamalar: faqat o\'zgargan maydonlar qo\'yiladi', () => {
    const synced = createEmptyData()
    const outbox = buildOutbox(synced, { ...synced, settings: { ...synced.settings, phone: '+998 90 000 00 00' } })!
    const server = { ...createEmptyData(), settings: { ...synced.settings, address: 'Toshkent' } }
    const rebased = rebaseOutbox(server, outbox)
    expect(rebased.data.settings.phone).toBe('+998 90 000 00 00')
    expect(rebased.data.settings.address).toBe('Toshkent')
  })

  it('o\'zgarish bo\'lmasa — yozuv yo\'q; eski (2 haftadan ortiq) yoki buzuq yozuv e\'tiborsiz', () => {
    const data = createEmptyData()
    expect(buildOutbox(data, data)).toBeNull()
    const outbox = buildOutbox(data, { ...data, customers: [makeCustomer({ id: 'a' })] }, new Date('2026-11-01T00:00:00Z'))
    saveOutbox(KEY, outbox)
    expect(loadOutbox(KEY, Date.parse('2026-11-10T00:00:00Z'))).not.toBeNull()
    expect(loadOutbox(KEY, Date.parse('2026-11-20T00:00:00Z'))).toBeNull()
    localStorage.setItem(KEY, '{buzuq')
    expect(loadOutbox(KEY)).toBeNull()
  })
})
