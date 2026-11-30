// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { generateDemo } from './demo/generator'
import { decodeTable, encodeTable, isCompactTable } from './tableCodec'
import { createEmptyData, LEGACY_TRANSACTIONS_KEY, loadData, readJson, saveAll, STORAGE_KEYS } from './storage.service'
import { makeTransaction } from '../test/helpers'

afterEach(() => localStorage.clear())

const NOW = new Date('2026-11-20T09:00:00')

describe('To\'lovlar ixcham saqlanadi', () => {
  it('yo\'qotishsiz: maydonlar, ixtiyoriy maydonlar, -1 va 0 qiymatlar saqlanadi; joy kamida 2,5 barobar kam', () => {
    const { transactions } = generateDemo(NOW)
    const odd = [makeTransaction({ id: 'z1', amount: -1 }), makeTransaction({ id: 'z2', amount: 0, note: '' })]
    const list = [...transactions, ...odd]
    const encoded = encodeTable(list)
    expect(isCompactTable(encoded)).toBe(true)
    if (!isCompactTable(encoded)) return
    expect(decodeTable(JSON.parse(JSON.stringify(encoded)))).toEqual(list)
    expect(JSON.stringify(list).length / JSON.stringify(encoded).length).toBeGreaterThan(2.5)
  })

  it('null yoki obyekt bo\'lmagan qiymat bo\'lsa — siqilmaydi', () => {
    const list = [{ id: 'a', note: null }]
    expect(encodeTable(list)).toEqual(list)
  })

  it('eski kalitdagi to\'lovlar o\'qiladi; ikkala kalitda bo\'lsa — eski kalitdagisi; yozilgach eski kalit o\'chadi', () => {
    const data = { ...createEmptyData(), ...generateDemo(NOW) }
    saveAll(data)
    expect((localStorage.getItem(STORAGE_KEYS.transactions) ?? '').startsWith('{"$tbl":1')).toBe(true)
    const first = data.transactions[0]
    const edited = { ...first, note: 'Eski versiyada o\'zgartirildi' }
    const added = makeTransaction({ id: 'old-new', amount: 123_000, date: '2026-11-19T07:00:00.000Z', customerId: undefined, customerName: undefined, category: 'other_income' })
    localStorage.setItem(LEGACY_TRANSACTIONS_KEY, JSON.stringify([edited, added]))
    const { data: loaded } = loadData()
    expect(loaded.transactions).toHaveLength(data.transactions.length + 1)
    expect(loaded.transactions.find((t) => t.id === first.id)?.note).toBe('Eski versiyada o\'zgartirildi')
    expect(localStorage.getItem(LEGACY_TRANSACTIONS_KEY)).toBeNull()
    expect((readJson(STORAGE_KEYS.transactions) as unknown[]).length).toBe(data.transactions.length + 1)
  })
})
