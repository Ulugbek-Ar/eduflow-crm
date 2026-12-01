// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmProvider } from '../ui/ConfirmDialog'
import { ToastProvider } from '../ui/Toast'
import { useDashboard } from '../../context/useDashboard'
import { saveCachedSnapshot } from '../../data/offlineCache'
import type { CloudSync } from '../../data/supabase'
import type { CloudAuthExtras } from '../../hooks/useAuth'
import { createEmptyData } from '../../services/storage.service'
import { makeCustomer } from '../../test/helpers'
import { CloudDataGate } from './CloudScreens'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

function Names() {
  const { customers } = useDashboard()
  return <output data-testid="names">{customers.map((c) => c.name).join(',')}</output>
}

const extras = (loadSnapshot: CloudAuthExtras['loadSnapshot']) =>
  ({
    org: { id: 'o1', name: 'Bilim', settings: createEmptyData().settings, subscription: { plan: 'pro', status: 'active', enforced: true } },
    loadSnapshot,
    createSync: () => ({ list: vi.fn(async () => undefined), settings: vi.fn(async () => undefined), setTrash: vi.fn(), purge: vi.fn() }) as unknown as CloudSync,
  }) as unknown as CloudAuthExtras

const renderGate = (cloud: CloudAuthExtras) =>
  render(
    <ToastProvider>
      <ConfirmProvider>
        <CloudDataGate cloud={cloud} userId="u1">
          <Names />
        </CloudDataGate>
      </ConfirmProvider>
    </ToastProvider>,
  )

describe('Bulut: internetsiz ochilish', () => {
  it('server javob bermasa — oxirgi saqlangan holat bilan ochiladi va bu haqda aytiladi', async () => {
    saveCachedSnapshot('u1', { data: { ...createEmptyData(), customers: [makeCustomer({ id: 'c1', name: 'Aziza' })] }, trash: [] })
    renderGate(extras(async () => Promise.reject(new Error('Failed to fetch'))))
    expect((await screen.findByTestId('names')).textContent).toBe('Aziza')
    expect(await screen.findByText(/Internet yo'q — .* holatidagi ma'lumot ko'rsatilmoqda/)).toBeTruthy()
  })

  it('nusxa bo\'lmasa — "Ma\'lumotni yuklab bo\'lmadi" va qayta urinish', async () => {
    renderGate(extras(async () => Promise.reject(new Error('Failed to fetch'))))
    expect(await screen.findByRole('button', { name: 'Qayta urinish' })).toBeTruthy()
  })

  it('muvaffaqiyatli yuklash keyingi safar uchun saqlanadi', async () => {
    renderGate(extras(async () => ({ data: { ...createEmptyData(), customers: [makeCustomer({ id: 'c2', name: 'Bobur' })] }, trash: [] })))
    expect((await screen.findByTestId('names')).textContent).toBe('Bobur')
    expect(localStorage.getItem('apex:cloud-cache:u1')).toContain('Bobur')
  })
})
