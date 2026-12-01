// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeCustomer, plain, renderSignedIn } from '../../test/helpers'
import { readJson, STORAGE_KEYS } from '../../services/storage.service'

describe('To\'lov qo\'shish', () => {
  it('summa formatlanadi, to\'lov jurnalga mijoz nomi bilan yoziladi', async () => {
    const { user } = await renderSignedIn({ customers: [makeCustomer()] })
    await user.click(screen.getByRole('button', { name: 'Moliya va kassa' }))
    await user.click(await screen.findByRole('button', { name: 'To\'lov qabul qilish' }))
    const dialog = await screen.findByRole('dialog', { name: 'To\'lov qabul qilish' })

    const amount = within(dialog).getByLabelText(/Summa/) as HTMLInputElement
    await user.type(amount, '650000')
    expect(plain(amount.value)).toBe('650 000')

    await user.type(within(dialog).getByLabelText(/Mijoz/), 'Aziza')
    await user.click(await within(dialog).findByRole('option', { name: /Aziza Karimova/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Saqlash' }))

    expect(await screen.findByText((text) => plain(text) === 'To\'lov qayd etildi: 650 000 so\'m')).toBeTruthy()
    const journal = screen.getByRole('region', { name: 'Tranzaksiyalar jurnali' })
    expect(within(journal).getByText('1 ta yozuv', { exact: false })).toBeTruthy()
    expect(within(journal).getByRole('button', { name: 'Aziza Karimova' })).toBeTruthy()

    const stored = (readJson(STORAGE_KEYS.transactions) ?? []) as Array<{ customerName?: string; amount: number }>
    expect(stored[0]).toMatchObject({ amount: 650_000, customerName: 'Aziza Karimova' })
  })

  it('summasiz saqlab bo\'lmaydi', async () => {
    const { user } = await renderSignedIn()
    await user.click(screen.getByRole('button', { name: 'Moliya va kassa' }))
    await user.click(await screen.findByRole('button', { name: 'To\'lov qabul qilish' }))
    const dialog = await screen.findByRole('dialog', { name: 'To\'lov qabul qilish' })
    await user.click(within(dialog).getByRole('button', { name: 'Saqlash' }))
    expect(screen.getByRole('dialog', { name: 'To\'lov qabul qilish' })).toBeTruthy()
    expect(readJson(STORAGE_KEYS.transactions)).toEqual([])
  })

  it('A-02: menejerga "Chiqim" ko\'rinmaydi (xarajat yozib, ma\'lumotni yo\'qotmaydi)', async () => {
    const { user } = await renderSignedIn({ customers: [makeCustomer()] }, { role: 'manager' })
    await user.click(screen.getByRole('button', { name: 'Moliya va kassa' }))
    await user.click(await screen.findByRole('button', { name: 'To\'lov qabul qilish' }))
    const dialog = await screen.findByRole('dialog', { name: 'To\'lov qabul qilish' })
    expect(within(dialog).queryByRole('button', { name: 'Chiqim' })).toBeNull()
  })

  it('QA-22: to\'lov qabul qilishda "Status" yashirin ("Qo\'shimcha" ichida), standart — To\'langan', async () => {
    const { user } = await renderSignedIn({ customers: [makeCustomer()] })
    await user.click(screen.getByRole('button', { name: 'Moliya va kassa' }))
    await user.click(await screen.findByRole('button', { name: 'To\'lov qabul qilish' }))
    const dialog = await screen.findByRole('dialog', { name: 'To\'lov qabul qilish' })
    expect(within(dialog).getByLabelText('Status').closest('details')?.open).toBe(false)
  })
})

