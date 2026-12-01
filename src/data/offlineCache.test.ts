// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { createEmptyData } from '../services/storage.service'
import { generateDemo } from '../services/demo/generator'
import { clearCloudCache, loadCachedAuth, loadCachedSnapshot, saveCachedAuth, saveCachedSnapshot, sessionUserId } from './offlineCache'
import type { CloudOrg, CloudProfile } from './supabase'

afterEach(() => localStorage.clear())

const profile = { id: 'u1', organizationId: 'o1', login: 'admin@a.uz', fullName: 'Dilshod', title: '', role: 'admin', status: 'active', createdAt: '2026-11-01T00:00:00.000Z' } as unknown as CloudProfile
const org = { id: 'o1', name: 'Bilim', settings: createEmptyData().settings, subscription: { plan: 'pro', status: 'active', enforced: true } } as CloudOrg

describe('Bulut: internetsiz ochilish uchun brauzerdagi nusxa', () => {
  it('seans foydalanuvchisi bo\'yicha: profil va markaz; boshqa foydalanuvchi ko\'rmaydi', () => {
    localStorage.setItem('eduflow-cloud-auth', JSON.stringify({ user: { id: 'u1' } }))
    expect(sessionUserId()).toBe('u1')
    saveCachedAuth({ profile, staff: [profile], org })
    expect(loadCachedAuth()?.org.name).toBe('Bilim')
    expect(loadCachedAuth('u2')).toBeNull()
  })

  it('markaz ma\'lumoti ixcham saqlanadi va yo\'qotishsiz qaytadi; chiqishda o\'chadi', () => {
    const demo = generateDemo(new Date('2026-11-20T09:00:00'))
    const data = { ...createEmptyData(), ...demo }
    expect(saveCachedSnapshot('u1', { data, trash: [] })).toBe(true)
    const cached = loadCachedSnapshot('u1')
    expect(cached?.data.customers).toEqual(data.customers)
    expect(cached?.data.transactions).toEqual(data.transactions)
    expect(cached?.data.attendance.length).toBe(data.attendance.length)
    expect(loadCachedSnapshot('u2')).toBeNull()
    clearCloudCache()
    expect(loadCachedSnapshot('u1')).toBeNull()
  })
})
