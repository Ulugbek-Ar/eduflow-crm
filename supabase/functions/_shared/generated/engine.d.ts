// engine.js (src/server/engine.ts yig'masi) uchun qo'lda yozilgan turlar: TypeScript avtomatik, Deno — @ts-types orqali.
// API o'zgarsa shu faylni ham yangilang (src/server/engine.test.ts eksportlar ro'yxatini solishtiradi)
export type Row = Record<string, unknown>

export interface OrgRows {
  settings: unknown
  customers: Row[]
  courses: Row[]
  transactions: Row[]
  groups: Row[]
  enrollments: Row[]
  attendance?: Row[]
  // v13: imtihonlar (bot — oxirgi baholar)
  exams?: Row[]
}

export interface CustomerReport {
  customerId: string
  name: string
  debt: number
  advance: number
  monthly: number
  link: string | null
  currency: string
  // Qarz guruh bo'yicha va to'lanmagan oylar
  debtParts?: Array<{ label: string; debt: number; months: string[] }>
  groups: Array<{ name: string; days: string[]; startTime: string; endTime: string; room: string }>
  // v13: oxirgi 5 ta baho (yangisi birinchi)
  grades?: Array<{ title: string; date: string; score: number; maxScore: number; group: string }>
  // v1.3.2: uy vazifalari
  homework?: Array<{ title: string; due: string; note: string; done: boolean; group: string }>
  // Davomat faqat ikki holatda (ilova bilan bir xil): eski "kechikdi" — keldi, "sababli" — kelmadi
  attendance: { present: number; absent: number; rate: number | null; recent: Array<{ date: string; status: 'present' | 'absent'; group: string }> }
}

export interface DebtorReminder {
  customerId: string
  name: string
  phone: string
  debt: number
  label: string
  text: string
}

export declare function debtorReminders(rows: OrgRows, options: { now: Date; lang: 'uz' | 'ru'; withLink: boolean }): DebtorReminder[]

export declare function customerReports(rows: OrgRows, customerIds: readonly string[], options: { now: Date; lang: 'uz' | 'ru' }): CustomerReport[]

export declare function tashkentNow(utcMs: number): Date
export interface PaymentPart {
  enrollmentId: string | null
  amount: number
}
export declare function allocatePayment(rows: OrgRows, customerId: string, amountSom: number, now: Date): PaymentPart[]
export declare function pickDebtor(rows: OrgRows, customerIds: readonly string[], now: Date): string | null
