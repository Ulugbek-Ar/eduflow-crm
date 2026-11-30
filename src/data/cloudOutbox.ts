// Bulutli rejim: internet yo'qligida kiritilgan, serverga yetib bormagan o'zgarishlar brauzerga yoziladi.
// Sahifa yopilsa yoki yangilansa ham yo'qolmaydi: keyingi kirishda serverdagi yangi holat ustiga qayta qo'yiladi
// va yuboriladi. Boshqa xodim shu yozuvni o'zgartirgan bo'lsa — optimistik qulf (updated_at) ustidan yozdirmaydi.
// Faqat farq saqlanadi (o'zgargan yozuvning eski va yangi ko'rinishi, o'chirilganlar id'si) — butun ro'yxat emas
import type { Settings } from '../types/dashboard.types'
import { LIST_KEYS, type ListKey, type StoredData } from '../services/storage.service'
import { diffById } from './diff'

type Item = { id: string }

interface ListChanges {
  // O'zgarishdan oldingi (serverdan olingan) ko'rinish — optimistik qulf uchun; yangi yozuvda yo'q
  base: Item[]
  upserts: Item[]
  removedIds: string[]
}

interface SettingsChanges {
  base: Partial<Settings>
  next: Partial<Settings>
}

export interface Outbox {
  savedAt: string
  lists: Partial<Record<ListKey, ListChanges>>
  settings?: SettingsChanges
}

// Juda eski yozuvlar (2 haftadan ortiq) qayta qo'yilmaydi — server holati allaqachon butunlay boshqacha
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000

export const outboxKey = (orgId: string, userId: string) => `apex:cloud-outbox:${orgId}:${userId}`

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isItems = (v: unknown): v is Item[] => Array.isArray(v) && v.every((x) => isRecord(x) && typeof x.id === 'string')

// Yuborilmagan farq: synced (serverdagi oxirgi ma'lum holat) → latest (ilovadagi holat)
export function buildOutbox(synced: StoredData, latest: StoredData, now = new Date()): Outbox | null {
  const lists: Outbox['lists'] = {}
  let empty = true
  for (const key of LIST_KEYS) {
    if (synced[key] === latest[key]) continue
    const prev = synced[key] as readonly Item[]
    const { upserts, removedIds } = diffById(prev, latest[key] as readonly Item[])
    if (!upserts.length && !removedIds.length) continue
    const touched = new Set([...upserts.map((i) => i.id), ...removedIds])
    lists[key] = { base: prev.filter((i) => touched.has(i.id)), upserts, removedIds }
    empty = false
  }
  let settings: SettingsChanges | undefined
  if (synced.settings !== latest.settings) {
    const base: Record<string, unknown> = {}
    const next: Record<string, unknown> = {}
    const before = synced.settings as unknown as Record<string, unknown>
    const after = latest.settings as unknown as Record<string, unknown>
    for (const field of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (JSON.stringify(before[field]) === JSON.stringify(after[field])) continue
      base[field] = before[field]
      next[field] = after[field]
    }
    if (Object.keys(next).length) {
      settings = { base: base as Partial<Settings>, next: next as Partial<Settings> }
      empty = false
    }
  }
  return empty ? null : { savedAt: now.toISOString(), lists, ...(settings ? { settings } : {}) }
}

// Yuborilmagan o'zgarishlar soni (yozuvlar + sozlama maydonlari)
export function outboxSize(outbox: Outbox | null): number {
  if (!outbox) return 0
  let n = Object.keys(outbox.settings?.next ?? {}).length
  for (const c of Object.values(outbox.lists)) n += (c?.upserts.length ?? 0) + (c?.removedIds.length ?? 0)
  return n
}

export function saveOutbox(key: string, outbox: Outbox | null): boolean {
  try {
    if (outbox) localStorage.setItem(key, JSON.stringify(outbox))
    else localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function loadOutbox(key: string, now = Date.now()): Outbox | null {
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || typeof parsed.savedAt !== 'string' || !isRecord(parsed.lists)) return null
    const age = now - Date.parse(parsed.savedAt)
    if (!(age >= 0 && age <= MAX_AGE_MS)) return null
    const lists: Outbox['lists'] = {}
    for (const k of LIST_KEYS) {
      const c = parsed.lists[k]
      if (!isRecord(c) || !isItems(c.base) || !isItems(c.upserts) || !Array.isArray(c.removedIds)) continue
      lists[k] = { base: c.base, upserts: c.upserts, removedIds: c.removedIds.filter((id): id is string => typeof id === 'string') }
    }
    const s = parsed.settings
    const settings = isRecord(s) && isRecord(s.base) && isRecord(s.next) ? { base: s.base as Partial<Settings>, next: s.next as Partial<Settings> } : undefined
    return { savedAt: parsed.savedAt, lists, ...(settings ? { settings } : {}) }
  } catch {
    return null
  }
}

export interface Rebased {
  // Ilovada ko'rsatiladigan holat: server + yuborilmagan o'zgarishlar
  data: StoredData
  // Yuborish uchun "oldingi" holat: server, lekin o'zgargan yozuvlar — o'zgarishdan oldingi ko'rinishi bilan.
  // Shunda boshqa xodim shu orada o'zgartirgan yozuv konflikt sifatida aniqlanadi (ustidan yozilmaydi)
  synced: StoredData
  // Qayta qo'yilgan o'zgarishlar soni
  restored: number
  // Boshqa xodim o'chirgan yozuvga kiritilgan o'zgarishlar — tashlab yuborildi
  skipped: number
}

export function rebaseOutbox(server: StoredData, outbox: Outbox): Rebased {
  const data = { ...server } as Record<string, unknown>
  const synced = { ...server } as Record<string, unknown>
  let restored = 0
  let skipped = 0
  for (const key of LIST_KEYS) {
    const changes = outbox.lists[key]
    if (!changes) continue
    const current = server[key] as readonly Item[]
    const onServer = new Map(current.map((i) => [i.id, i]))
    const base = new Map(changes.base.map((i) => [i.id, i]))
    const upserts = new Map<string, Item>()
    for (const item of changes.upserts) {
      // Avval serverda bo'lgan, endi yo'q (boshqa xodim savatchaga o'tkazgan) — qayta tiklanmaydi
      if (base.has(item.id) && !onServer.has(item.id)) {
        skipped++
        continue
      }
      upserts.set(item.id, item)
    }
    const removed = new Set(changes.removedIds.filter((id) => onServer.has(id)))
    if (!upserts.size && !removed.size) continue
    restored += upserts.size + removed.size
    const next = current.filter((i) => !removed.has(i.id)).map((i) => upserts.get(i.id) ?? i)
    for (const [id, item] of upserts) if (!onServer.has(id)) next.push(item)
    data[key] = next
    synced[key] = current.map((i) => (upserts.has(i.id) || removed.has(i.id) ? (base.get(i.id) ?? i) : i))
  }
  if (outbox.settings) {
    const fields = Object.keys(outbox.settings.next)
    if (fields.length) {
      data.settings = { ...server.settings, ...outbox.settings.next }
      restored += fields.length
    }
  }
  return { data: data as unknown as StoredData, synced: synced as unknown as StoredData, restored, skipped }
}
