// Davomat brauzer xotirasida ixcham ko'rinishda (lokal rejim). Bitta yozuv odatiy JSON'da ~157 belgi — bir yillik
// tarixli o'quvchi ma'lumotining ~87% i. Bir dars (guruh + sana + kim belgilagan + vaqt) bo'yicha guruhlanadi, holat —
// bitta harf: o'rtacha 6–8 barobar kam joy. Faqat saqlash formati: ilova, zaxira (JSON) va bulut odatiy ro'yxat bilan ishlaydi.
//
// { "$att": 1, "b": [[groupId, date, updatedAt, markedBy | "", [[id, customerId, "p"|"a"|"l"|"e", note?], ...]], ...] }
import type { AttendanceRecord, AttendanceStatus } from '../types/attendance.types'

const CODE: Record<AttendanceStatus, string> = { present: 'p', absent: 'a', late: 'l', excused: 'e' }
const STATUS: Record<string, AttendanceStatus> = { p: 'present', a: 'absent', l: 'late', e: 'excused' }

type Entry = [string, string, string] | [string, string, string, string]
type Batch = [string, string, string, string, Entry[]]

export interface CompactAttendance {
  $att: 1
  b: Batch[]
}

export function isCompactAttendance(value: unknown): value is CompactAttendance {
  return typeof value === 'object' && value !== null && (value as { $att?: unknown }).$att === 1 && Array.isArray((value as { b?: unknown }).b)
}

// Noma'lum ko'rinishdagi yozuvlar (tekshiruvdan o'tmagan) o'z holicha qoldiriladi — normalizatsiya ularni ko'radi
export function encodeAttendance(records: readonly unknown[]): CompactAttendance | unknown[] {
  const batches = new Map<string, Batch>()
  for (const r of records) {
    const rec = r as Partial<AttendanceRecord>
    const code = rec.status ? CODE[rec.status] : undefined
    const plain = typeof rec.id === 'string' && typeof rec.groupId === 'string' && typeof rec.customerId === 'string' && typeof rec.date === 'string' && typeof rec.updatedAt === 'string'
    const extra = Object.keys(rec).some((k) => !['id', 'groupId', 'customerId', 'date', 'status', 'note', 'markedBy', 'updatedAt'].includes(k))
    if (!plain || !code || extra || (rec.note !== undefined && typeof rec.note !== 'string') || (rec.markedBy !== undefined && typeof rec.markedBy !== 'string') || rec.markedBy === '') {
      // Kutilmagan yozuv: siqib bo'lmaydi — butun ro'yxat odatiy ko'rinishda saqlanadi (ma'lumot yo'qolmasin)
      return [...records]
    }
    const key = `${rec.groupId}\u0000${rec.date}\u0000${rec.updatedAt}\u0000${rec.markedBy ?? ''}`
    let batch = batches.get(key)
    if (!batch) {
      batch = [rec.groupId as string, rec.date as string, rec.updatedAt as string, rec.markedBy ?? '', []]
      batches.set(key, batch)
    }
    batch[4].push(rec.note !== undefined ? [rec.id as string, rec.customerId as string, code, rec.note] : [rec.id as string, rec.customerId as string, code])
  }
  return { $att: 1, b: [...batches.values()] }
}

export function decodeAttendance(value: CompactAttendance): unknown[] {
  const out: unknown[] = []
  for (const batch of value.b) {
    if (!Array.isArray(batch) || !Array.isArray(batch[4])) continue
    const [groupId, date, updatedAt, markedBy] = batch
    for (const entry of batch[4]) {
      if (!Array.isArray(entry)) continue
      const [id, customerId, code, note] = entry
      // Maydonlar tartibi — AttendanceRecord dagidek
      const record: Record<string, unknown> = { id, groupId, customerId, date, status: STATUS[code] ?? code }
      if (note !== undefined) record.note = note
      if (markedBy) record.markedBy = markedBy
      record.updatedAt = updatedAt
      out.push(record)
    }
  }
  return out
}
