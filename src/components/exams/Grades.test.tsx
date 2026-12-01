// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import { beforeAll, describe, expect, it } from 'vitest'
import { createMockCourses } from '../../constants/mockData'
import { readJson, STORAGE_KEYS } from '../../services/storage.service'
import { makeCustomer, renderSignedIn } from '../../test/helpers'
import type { Exam } from '../../types/exam.types'
import type { Group } from '../../types/group.types'

const [ielts] = createMockCourses()
const group: Group = {
  id: 'g1', name: 'IELTS — kechki', courseId: ielts.id, room: '101', days: ['mon', 'wed', 'fri'], startTime: '18:00', endTime: '19:30',
  capacity: 10, startDate: '2026-09-01', status: 'active', createdAt: '2026-09-01T00:00:00.000Z',
}
const enrollment = (id: string, customerId: string) => ({ id, customerId, groupId: 'g1', startDate: '2026-09-01', status: 'active' as const, createdAt: '2026-09-01T00:00:00.000Z' })
const storedExams = () => (readJson(STORAGE_KEYS.exams) ?? []) as Exam[]

async function openGrades(exams: Exam[] = []) {
  const view = await renderSignedIn({
    groups: [group],
    customers: [makeCustomer({ id: 'c1', name: 'Aziza Karimova' }), makeCustomer({ id: 'c2', name: 'Bobur Aliyev', phone: '+998 90 222 33 44' })],
    enrollments: [enrollment('e1', 'c1'), enrollment('e2', 'c2')],
    exams,
  })
  await view.user.click(screen.getByRole('button', { name: 'Guruhlar' }))
  await view.user.click(await screen.findByRole('button', { name: 'IELTS — kechki' }))
  const drawer = await screen.findByRole('dialog', { name: 'IELTS — kechki' })
  await view.user.click(within(drawer).getByRole('tab', { name: 'Baholar' }))
  return { ...view, drawer }
}

// jsdom: fayl yuklab olish (Blob URL)
beforeAll(() => {
  URL.createObjectURL = () => 'blob:test'
  URL.revokeObjectURL = () => undefined
})

describe('Imtihonlar va baholar', () => {
  it('imtihon qo\'shiladi, ball yoziladi (vergul ham), o\'rtacha foizda; maksimumdan katta ball rad etiladi', async () => {
    const { user, drawer } = await openGrades()
    expect(within(drawer).getByText('Hali imtihon yo\'q.')).toBeTruthy()
    await user.click(within(drawer).getByRole('button', { name: 'Imtihon qo\'shish' }))
    const form = within(drawer).getByRole('form', { name: 'Yangi imtihon' })
    await user.type(within(form).getByLabelText(/Nomi/), 'Mock test 1')
    const max = within(form).getByLabelText(/Eng yuqori ball/)
    await user.clear(max)
    await user.type(max, '9')
    await user.click(within(form).getByRole('button', { name: 'Saqlash' }))
    expect(storedExams()).toMatchObject([{ title: 'Mock test 1', maxScore: 9, scores: {} }])

    const aziza = within(drawer).getByLabelText('Aziza Karimova — Mock test 1 bali')
    await user.type(aziza, '7,5{Enter}')
    expect(storedExams()[0].scores).toEqual({ c1: 7.5 })
    // Saqlangach katak yangilanadi (yangi element) — qayta topiladi
    const row = within(drawer).getByLabelText('Aziza Karimova — Mock test 1 bali').closest('tr') as HTMLElement
    expect(within(row).getByText('83,3%')).toBeTruthy()

    await user.type(within(drawer).getByLabelText('Bobur Aliyev — Mock test 1 bali'), '12{Enter}')
    expect(await screen.findByText('Ball 0 dan 9 gacha bo\'lishi kerak')).toBeTruthy()
    expect(storedExams()[0].scores).toEqual({ c1: 7.5 })
    expect((within(drawer).getByLabelText('Bobur Aliyev — Mock test 1 bali') as HTMLInputElement).value).toBe('')

    // Bo'sh qoldirilsa — baho olib tashlanadi
    await user.clear(within(drawer).getByLabelText('Aziza Karimova — Mock test 1 bali'))
    await user.tab()
    expect(storedExams()[0].scores).toEqual({})
  })

  it('imtihon tahrirlanadi va o\'chiriladi (tasdiq bilan)', async () => {
    const exam: Exam = { id: 'ex1', groupId: 'g1', title: 'Test', date: '2026-11-10', maxScore: 100, scores: { c1: 80, c2: 60 }, createdAt: '2026-11-10T08:00:00.000Z' }
    const { user, drawer } = await openGrades([exam])
    // Guruh o'rtachasi: 70%
    expect(within(drawer).getByText('70,0%')).toBeTruthy()
    // Eksport: jurnalga yoziladi
    await user.click(within(drawer).getByRole('button', { name: 'CSV' }))
    expect(JSON.stringify(readJson('apex:audit') ?? [])).toContain('Baholar: IELTS — kechki — CSV')
    await user.click(within(drawer).getByRole('button', { name: 'Tahrirlash: Test' }))
    const form = within(drawer).getByRole('form', { name: 'Imtihonni tahrirlash' })
    const title = within(form).getByLabelText(/Nomi/)
    await user.clear(title)
    await user.type(title, 'Oylik nazorat')
    await user.click(within(form).getByRole('button', { name: 'Saqlash' }))
    expect(storedExams()[0].title).toBe('Oylik nazorat')
    await user.click(within(drawer).getByRole('button', { name: 'O\'chirish: Oylik nazorat' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'O\'chirish' }))
    expect(storedExams()).toEqual([])
  })

  it('uy vazifasi: beriladi, kim bajargani belgilanadi; baholar jadvaliga kirmaydi', async () => {
    const view = await openGrades()
    const { user, drawer } = view
    await user.click(within(drawer).getByRole('tab', { name: 'Uy vazifalari' }))
    await user.click(within(drawer).getByRole('button', { name: 'Vazifa berish' }))
    const form = within(drawer).getByRole('form', { name: 'Yangi vazifa' })
    await user.type(within(form).getByLabelText(/Nomi/), '5-dars mashqlari')
    await user.click(within(form).getByRole('button', { name: 'Saqlash' }))
    expect(storedExams()).toMatchObject([{ title: '5-dars mashqlari', kind: 'homework', maxScore: 1, scores: {} }])
    const done = within(drawer).getByRole('group', { name: 'Kim bajardi: 5-dars mashqlari' })
    await user.click(within(done).getByLabelText('Aziza Karimova'))
    expect(storedExams()[0].scores).toEqual({ c1: 1 })
    expect(within(drawer).getByText(/Bajardi: 1 \/ 2/)).toBeTruthy()
    await user.click(within(drawer).getByRole('tab', { name: 'Baholar' }))
    expect(within(drawer).getByText('Hali imtihon yo\'q.')).toBeTruthy()
  })
})
