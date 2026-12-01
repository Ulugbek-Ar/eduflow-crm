// Bulutli rejim internetsiz ochilishi: oxirgi muvaffaqiyatli yuklangan holat (profil, markaz, xodimlar va markaz
// ma'lumoti) shu brauzerda saqlanadi. Internet bo'lmasa ilova shu nusxa bilan ochiladi; kiritilgan o'zgarishlar
// cloudOutbox orqali saqlanib, internet qaytganda yuboriladi va serverdagi yangi holat yuklanadi.
// Kalit xodim bo'yicha (umumiy kompyuterda boshqa xodim ko'rmaydi); chiqishda o'chiriladi. Ro'yxatlar ixcham
// (tableCodec, attendanceCodec) — brauzer xotirasini tejash uchun; sig'masa — shunchaki saqlanmaydi
import { decodeAttendance, encodeAttendance, isCompactAttendance } from '../services/attendanceCodec'
import { LIST_KEYS } from '../services/storage.service'
import type { StoredData } from '../services/storage.service'
import { decodeTable, encodeTable, isCompactTable } from '../services/tableCodec'
import type { CloudOrg, CloudProfile, CloudSnapshot } from './supabase'

const PREFIX = 'apex:cloud-cache:'
// Juda eski nusxa (2 haftadan ortiq) ishlatilmaydi
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000
// Supabase seansi saqlanadigan kalit (data/supabase.ts: storageKey)
const SESSION_KEY = 'eduflow-cloud-auth'

export interface CachedAuth {
  profile: CloudProfile
  staff: CloudProfile[]
  org: CloudOrg
}

interface CacheRecord {
  savedAt: string
  auth?: CachedAuth
  snapshot?: { data: Record<string, unknown>; trash: unknown[] }
}

const key = (userId: string) => `${PREFIX}${userId}`

function read(userId: string, now = Date.now()): CacheRecord | null {
  try {
    const raw = localStorage.getItem(key(userId))
    if (!raw) return null
    const record = JSON.parse(raw) as CacheRecord
    const age = now - Date.parse(record.savedAt)
    return age >= 0 && age <= MAX_AGE_MS ? record : null
  } catch {
    return null
  }
}

function write(userId: string, patch: Partial<CacheRecord>): boolean {
  try {
    const current = read(userId) ?? { savedAt: new Date().toISOString() }
    localStorage.setItem(key(userId), JSON.stringify({ ...current, ...patch, savedAt: new Date().toISOString() }))
    return true
  } catch {
    // Xotira to'lgan — internetsiz ochilish bo'lmaydi, lekin ilova odatdagidek ishlaydi
    return false
  }
}

// Internetsiz ham seansdagi foydalanuvchi id'si (Supabase uni brauzerda saqlaydi)
export function sessionUserId(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as { user?: { id?: unknown } }
    return typeof session.user?.id === 'string' ? session.user.id : null
  } catch {
    return null
  }
}

export function saveCachedAuth(auth: CachedAuth): void {
  write(auth.profile.id, { auth })
}

export function loadCachedAuth(userId: string | null = sessionUserId()): CachedAuth | null {
  if (!userId) return null
  const auth = read(userId)?.auth
  return auth && auth.profile.id === userId ? auth : null
}

export function saveCachedSnapshot(userId: string, snapshot: CloudSnapshot): boolean {
  const data: Record<string, unknown> = { settings: snapshot.data.settings }
  for (const k of LIST_KEYS) data[k] = k === 'attendance' ? encodeAttendance(snapshot.data.attendance) : encodeTable(snapshot.data[k] as unknown[])
  return write(userId, { snapshot: { data, trash: snapshot.trash } })
}

export function loadCachedSnapshot(userId: string): (CloudSnapshot & { savedAt: string }) | null {
  const record = read(userId)
  if (!record?.snapshot) return null
  const data: Record<string, unknown> = { settings: record.snapshot.data.settings }
  for (const k of LIST_KEYS) {
    const value = record.snapshot.data[k]
    data[k] = isCompactAttendance(value) ? decodeAttendance(value) : isCompactTable(value) ? decodeTable(value) : Array.isArray(value) ? value : []
  }
  return { data: data as unknown as StoredData, trash: (record.snapshot.trash ?? []) as CloudSnapshot['trash'], savedAt: record.savedAt }
}

// Chiqishda: shu brauzerdagi barcha bulut nusxalari (umumiy kompyuterda ma'lumot qolmasin)
export function clearCloudCache(): void {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIX)) localStorage.removeItem(k)
    }
  } catch {
    // e'tiborsiz
  }
}
