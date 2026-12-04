// Supabase bilan ishlash (bulutli rejim). Bu modul faqat VITE_SUPABASE_* berilganda yuklanadi —
// lokal/demo rejimda supabase-js umuman yuklab olinmaydi
import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { AuditEntry } from '../services/audit.service'
import type { StoredData } from '../services/storage.service'
import type { Subscription } from '../services/subscription.service'
import type { TrashEntry, TrashKind } from '../services/trash.service'
import type { Settings } from '../types/dashboard.types'
import type { PublicUser, Role, UserStatus } from '../types/user.types'
import type { ListKey } from '../services/storage.service'
import { isCustomerStageChange, sanitizeSettings } from '../utils/guards'
import { cloudConfig } from './config'
import { diffById } from './diff'
import type { Changes } from './diff'
import {
  attendanceToRow,
  branchToRow,
  courseToRow,
  customerToRow,
  enrollmentToRow,
  exceptionToRow,
  groupToRow,
  rowToAttendance,
  rowToBranch,
  rowToCourse,
  rowToCustomer as customerFields,
  rowToEnrollment,
  rowToException,
  rowToExam,
  examToRow,
  rowToGroup,
  rowToTeacher,
  rowToTransaction,
  isLiveTransactionRow,
  teacherToRow,
  transactionToRow,
} from './mappers'
import type { Row } from './mappers'

function rowToCustomer(row: Row) {
  const customer = customerFields(row)
  if (Array.isArray(row.stage_history) && row.stage_history.length) {
    customer.stageHistory = row.stage_history.filter(isCustomerStageChange)
  }
  return customer
}

let client: SupabaseClient | null = null

export function getClient(): SupabaseClient {
  if (client) return client
  const config = cloudConfig()
  if (!config) throw new Error('Supabase sozlanmagan')
  client = createClient(config.url, config.anonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'eduflow-cloud-auth' } })
  return client
}

// Testlar uchun: soxta mijozni o'rnatish
export function setClient(next: SupabaseClient | null): void {
  client = next
}

export interface CloudProfile extends PublicUser {
  organizationId: string
}

export interface CloudOrg {
  id: string
  name: string
  settings: Settings
  subscription: Subscription
}

type TrashTable = 'customers' | 'transactions' | 'courses' | 'teachers' | 'groups' | 'enrollments'
const TABLES: Record<TrashKind, TrashTable> = {
  customer: 'customers',
  transaction: 'transactions',
  course: 'courses',
  teacher: 'teachers',
  group: 'groups',
  enrollment: 'enrollments',
}

function profileFromRow(r: Row, email = ''): CloudProfile {
  return {
    id: String(r.id),
    organizationId: String(r.organization_id),
    login: email || String(r.email ?? r.id),
    fullName: String(r.full_name ?? ''),
    title: String(r.title ?? ''),
    role: r.role as Role,
    status: r.status as UserStatus,
    mustChange: Boolean(r.must_change_password),
    createdAt: String(r.created_at),
    ...(r.last_login_at ? { lastLoginAt: String(r.last_login_at) } : {}),
    ...(typeof r.branch_id === 'string' && r.branch_id ? { branchId: r.branch_id } : {}),
  }
}

function orgFromRow(r: Row): CloudOrg {
  return {
    id: String(r.id),
    name: String(r.name),
    settings: sanitizeSettings({ ...(r.settings as object), orgName: r.name }),
    subscription: {
      plan: r.plan as Subscription['plan'],
      status: r.status as Subscription['status'],
      ...(r.trial_ends_at ? { trialEndsAt: String(r.trial_ends_at) } : {}),
      ...(r.paid_until ? { paidUntil: String(r.paid_until) } : {}),
      enforced: true,
    },
  }
}

function fail(error: { message: string } | null): never | void {
  if (error) throw new Error(error.message)
}

// ===== Kirish =====
export type CloudLoginResult = { ok: true } | { ok: false; reason: 'invalid' | 'blocked' | 'network'; message?: string }

export async function signIn(email: string, password: string): Promise<CloudLoginResult> {
  const { error } = await getClient().auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error) return { ok: false, reason: error.status && error.status >= 500 ? 'network' : 'invalid', message: error.message }
  const profile = await loadOwnProfile()
  if (!profile || profile.status === 'blocked') {
    await getClient().auth.signOut()
    return { ok: false, reason: 'blocked' }
  }
  await getClient().rpc('touch_login')
  await logEvent('auth.login', profile.login)
  return { ok: true }
}

// Ro'yxatdan o'tish: Auth foydalanuvchi + markaz (14 kun sinov). Email tasdiqlash yoqilgan bo'lsa — seans keyin
export async function signUp(input: { email: string; password: string; orgName: string; fullName: string; title: string }): Promise<'ready' | 'confirm-email'> {
  const sb = getClient()
  const { data, error } = await sb.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}app`, data: { org_name: input.orgName, full_name: input.fullName, title: input.title } },
  })
  fail(error)
  if (!data.session) return 'confirm-email'
  const { error: orgError } = await sb.rpc('create_organization', { p_name: input.orgName, p_full_name: input.fullName, p_title: input.title })
  fail(orgError)
  return 'ready'
}

// Kirgan foydalanuvchi profili; email tasdiqlangach birinchi kirishda markaz hali yaratilmagan bo'lsa —
// ro'yxatdan o'tishda berilgan ma'lumot bilan yaratiladi. Profil bir marta o'qiladi (ortiqcha so'rovsiz)
export async function ensureOrganization(): Promise<CloudProfile | null> {
  const sb = getClient()
  const profile = await loadOwnProfile()
  if (profile) return profile
  const { data } = await sb.auth.getUser()
  const meta = (data.user?.user_metadata ?? {}) as Record<string, string>
  if (!data.user || !meta.org_name) return null
  const { error } = await sb.rpc('create_organization', { p_name: meta.org_name, p_full_name: meta.full_name ?? data.user.email ?? '', p_title: meta.title ?? '' })
  // Markaz yaratilmasa (masalan, allaqachon bor) — avvalgidek profilsiz davom etamiz, ulanish xatosi emas
  if (error) return null
  return loadOwnProfile()
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await getClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}app`,
  })
  fail(error)
}

export async function changePassword(newPassword: string): Promise<void> {
  const sb = getClient()
  const { error } = await sb.auth.updateUser({ password: newPassword })
  fail(error)
  await sb.rpc('password_changed')
  await logEvent('auth.password', 'Parol almashtirildi')
}

// Joriy parolni tekshirish (login/parol almashtirishdan oldin)
export async function verifyPassword(email: string, password: string): Promise<boolean> {
  const { error } = await getClient().auth.signInWithPassword({ email, password })
  return !error
}

export async function changeEmail(email: string): Promise<void> {
  const { error } = await getClient().auth.updateUser({ email: email.trim().toLowerCase() })
  fail(error)
}

export async function signOut(scope: 'local' | 'others' | 'global' = 'local'): Promise<void> {
  if (scope === 'local') await logEvent('auth.logout', '').catch(() => undefined)
  await getClient().auth.signOut({ scope })
}

export async function currentEmail(): Promise<string | null> {
  const { data } = await getClient().auth.getSession()
  return data.session?.user.email ?? null
}

// ===== Profil, xodimlar, markaz =====
// Seans yo'q — null. Tarmoq/server xatosi — istisno (foydalanuvchi "chiqib ketgan" deb ko'rsatilmasin)
export async function loadOwnProfile(): Promise<CloudProfile | null> {
  const sb = getClient()
  const { data: session } = await sb.auth.getSession()
  if (!session.session) return null
  const { data: auth, error: authError } = await sb.auth.getUser()
  if (authError) {
    // Token yaroqsiz yoki foydalanuvchi o'chirilgan — haqiqatan ham kirilmagan
    const status = (authError as { status?: number }).status
    if (status && status >= 400 && status < 500) return null
    throw new Error(authError.message)
  }
  if (!auth.user) return null
  const { data, error } = await sb.from('profiles').select('*').eq('id', auth.user.id).maybeSingle()
  fail(error)
  return data ? profileFromRow(data as Row, auth.user.email ?? '') : null
}

export async function loadStaff(): Promise<CloudProfile[]> {
  const { data, error } = await getClient().from('profiles').select('*').order('created_at')
  fail(error)
  return ((data ?? []) as Row[]).map((r) => profileFromRow(r))
}

export async function loadOrganization(): Promise<CloudOrg | null> {
  const { data } = await getClient().from('organizations').select('*').maybeSingle()
  return data ? orgFromRow(data as Row) : null
}

export async function saveSettings(org: string, settings: Settings): Promise<void> {
  // RLS ruxsat bermasa (muddat tugagan, huquq yo'q) UPDATE xatosiz 0 qator qaytaradi — buni xato deb bilamiz,
  // aks holda ilova "saqlandi" deb o'ylab qoladi
  const { data, error } = await getClient().from('organizations').update({ name: settings.orgName, settings }).eq('id', org).select('id')
  fail(error)
  if (Array.isArray(data) && data.length === 0) throw new Error('Sozlamalar saqlanmadi: ruxsat yo\'q yoki tarif muddati tugagan')
}

export async function updateOwnProfile(fullName: string, title: string): Promise<void> {
  const { error } = await getClient().rpc('update_own_profile', { p_full_name: fullName, p_title: title })
  fail(error)
}

// Xodimni filialga biriktirish (null — butun markaz). Serverda: faqat filialsiz administrator, oxirgi filialsiz administrator himoyasi
export async function setStaffBranch(id: string, branchId: string | null): Promise<void> {
  const { error } = await getClient().rpc('set_staff_branch', { p_id: id, p_branch: branchId })
  fail(error)
}

export async function updateStaff(id: string, patch: { role?: Role; status?: UserStatus; fullName?: string; title?: string }): Promise<void> {
  const { error } = await getClient().rpc('update_staff', {
    p_id: id,
    p_role: patch.role ?? null,
    p_status: patch.status ?? null,
    p_full_name: patch.fullName ?? null,
    p_title: patch.title ?? null,
  })
  fail(error)
}

async function invokeStaff(body: Record<string, unknown>): Promise<{ id?: string; password: string }> {
  const { data, error } = await getClient().functions.invoke('staff', { body })
  if (error) {
    // Edge Function xato matni javob tanasida
    const context = (error as { context?: Response }).context
    const detail = context ? await context.json().catch(() => null) : null
    throw new Error((detail as { error?: string } | null)?.error ?? error.message)
  }
  return data as { id?: string; password: string }
}

export function inviteStaff(input: { email: string; fullName: string; title: string; role: Role; password: string; teacherId?: string; branchId?: string }) {
  return invokeStaff({ action: 'invite', ...input })
}

export function resetStaffPassword(id: string) {
  return invokeStaff({ action: 'reset', id })
}

// ===== Ma'lumot =====
export interface CloudSnapshot {
  data: StoredData
  trash: TrashEntry[]
}

// role — kirgan xodim roli: o'qituvchi mijozlar jadvalini ko'rmaydi (RLS) — o'quvchilar ismi teacher_roster() dan
// (telefonsiz); o'qituvchilar ro'yxatini (maosh qoidasi bilan) faqat teachers.manage / payroll.view ko'radi,
// qolganlar teacher_directory() dan ism va fanlarni oladi
// Supabase (PostgREST) bitta javobda ko'pi bilan ~1000 qator beradi (loyiha sozlamasi "Max rows"), .limit() buni
// oshirmaydi. Shuning uchun katta jadvallar sahifalab o'qiladi: hammasi kelguncha .range() bilan
export const PAGE_SIZE = 1000
type Page = { data: unknown[] | null; error: { message: string } | null; count?: number | null }
type Pager = (from: number, to: number) => PromiseLike<Page>

export async function fetchAll(page: Pager, pageSize = PAGE_SIZE): Promise<{ data: Row[]; error: { message: string } | null }> {
  const all: Row[] = []
  for (;;) {
    const res = await page(all.length, all.length + pageSize - 1)
    if (res.error) return { data: all, error: res.error }
    const rows = (res.data ?? []) as Row[]
    all.push(...rows)
    // Jami soni ma'lum bo'lsa — unga qarab; bo'lmasa sahifa to'lmagan bo'lsa tugadi. Server sahifani kichikroq
    // kessa ham (max_rows < pageSize), count bo'yicha davom etadi
    const total = typeof res.count === 'number' ? res.count : null
    if (rows.length === 0 || (total !== null ? all.length >= total : rows.length < pageSize)) return { data: all, error: null }
  }
}

export async function loadSnapshot(org: CloudOrg, role: Role = 'admin'): Promise<CloudSnapshot> {
  const sb = getClient()
  const seesTeachers = role === 'admin' || role === 'cashier' || role === 'viewer' || role === 'teacher'
  const table = (name: string, order = 'id') => fetchAll((from, to) => sb.from(name).select('*', { count: 'exact' }).order(order).range(from, to))
  const [customers, transactions, courses, teachers, groups, enrollments, attendance, exceptions, exams, branches] = await Promise.all([
    role === 'teacher' ? fetchAll((from, to) => sb.rpc('teacher_roster').order('id').range(from, to)) : table('customers'),
    table('transactions'),
    table('courses'),
    seesTeachers ? table('teachers') : fetchAll((from, to) => sb.rpc('teacher_directory').order('id').range(from, to)),
    table('groups'),
    table('enrollments'),
    table('attendance'),
    table('lesson_exceptions'),
    // Imtihonlar migratsiyasi qo'llanmagan bazada jadval yo'q — baholarsiz ishlayveradi
    table('exams'),
    // Filiallar migratsiyasi qo'llanmagan bazada jadval yo'q — filialsiz ishlayveradi (xato pastda e'tiborsiz qoldiriladi)
    table('branches', 'created_at'),
  ])
  for (const r of [customers, transactions, courses, teachers, groups, enrollments, attendance, exceptions]) fail(r.error)
  const active = (rows: unknown[] | null) => ((rows ?? []) as Row[]).filter((r) => !r.deleted_at)
  const deleted = (rows: unknown[] | null) => ((rows ?? []) as Row[]).filter((r) => r.deleted_at)
  const meta = (r: Row) => ({ id: String(r.id), deletedAt: String(r.deleted_at), deletedBy: String(r.deleted_by ?? '') })
  const trash: TrashEntry[] = [
    ...deleted(customers.data).map((r) => ({ kind: 'customer' as const, ...meta(r), item: rowToCustomer(r) })),
    ...deleted(transactions.data).map((r) => ({ kind: 'transaction' as const, ...meta(r), item: rowToTransaction(r) })),
    ...deleted(courses.data).map((r) => ({ kind: 'course' as const, ...meta(r), item: rowToCourse(r) })),
    ...deleted(teachers.data).map((r) => ({ kind: 'teacher' as const, ...meta(r), item: rowToTeacher(r) })),
    ...deleted(groups.data).map((r) => ({ kind: 'group' as const, ...meta(r), item: rowToGroup(r) })),
    ...deleted(enrollments.data).map((r) => ({ kind: 'enrollment' as const, ...meta(r), item: rowToEnrollment(r) })),
  ]
  return {
    data: {
      customers: active(customers.data).map(rowToCustomer),
      transactions: active(transactions.data).filter(isLiveTransactionRow).map(rowToTransaction),
      courses: active(courses.data).map(rowToCourse),
      settings: org.settings,
      teachers: active(teachers.data).map(rowToTeacher),
      groups: active(groups.data).map(rowToGroup),
      enrollments: active(enrollments.data).map(rowToEnrollment),
      attendance: ((attendance.data ?? []) as Row[]).map(rowToAttendance),
      lessonExceptions: ((exceptions.data ?? []) as Row[]).map(rowToException),
      exams: exams.error ? [] : ((exams.data ?? []) as Row[]).map(rowToExam),
      branches: branches.error ? [] : ((branches.data ?? []) as Row[]).map(rowToBranch),
    },
    trash,
  }
}

// ===== Ota-onalar kabineti havolasi (parent_links) =====
export async function createParentLink(customerId: string): Promise<string> {
  const { data, error } = await getClient().rpc('create_parent_link', { p_customer: customerId })
  fail(error)
  return String(data)
}

export async function revokeParentLink(customerId: string): Promise<void> {
  const { error } = await getClient().rpc('revoke_parent_link', { p_customer: customerId })
  fail(error)
}

// ===== Push-bildirishnomalar (shu qurilma obunasi) =====
export async function savePushSubscription(endpoint: string, p256dh: string, auth: string): Promise<void> {
  const { error } = await getClient().rpc('save_push_subscription', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth })
  fail(error)
}

export async function deletePushSubscription(endpoint: string): Promise<void> {
  const { error } = await getClient().rpc('delete_push_subscription', { p_endpoint: endpoint })
  fail(error)
}

// ===== Sertifikatlar (tekshirish kodi) =====
export async function issueCertificate(input: { customerId: string; student: string; course: string; group: string; start: string; end?: string }): Promise<string> {
  const { data, error } = await getClient().rpc('issue_certificate', {
    p_customer: input.customerId,
    p_student: input.student,
    p_course: input.course,
    p_group: input.group,
    p_start: input.start || null,
    p_end: input.end || null,
  })
  fail(error)
  return String(data)
}

export interface IssuedCertificate {
  code: string
  courseName: string
  groupName: string
  issuedAt: string
  revoked: boolean
}

export async function listCertificates(customerId: string): Promise<IssuedCertificate[]> {
  const { data, error } = await getClient().rpc('list_certificates', { p_customer: customerId })
  fail(error)
  return ((data ?? []) as Row[]).map((r) => ({ code: String(r.code), courseName: String(r.course_name ?? ''), groupName: String(r.group_name ?? ''), issuedAt: String(r.issued_at), revoked: r.revoked === true }))
}

export async function revokeCertificate(code: string): Promise<void> {
  const { error } = await getClient().rpc('revoke_certificate', { p_code: code })
  fail(error)
}

// ===== Xatolar jurnali (sotuvchi paneli) =====
export async function reportClientError(r: { message: string; stack: string; url: string; userAgent: string; version: string }): Promise<void> {
  await getClient().rpc('report_client_error', { p_message: r.message, p_stack: r.stack, p_url: r.url, p_user_agent: r.userAgent, p_version: r.version })
}

// ===== Obuna to'lovi so'rovi (markaz -> sotuvchi) =====
export type BillingMethod = 'click' | 'payme' | 'transfer' | 'cash'
export interface BillingRequest {
  id: number
  createdAt: string
  plan: 'standard' | 'pro'
  months: number
  method: BillingMethod
  status: 'pending' | 'confirmed' | 'rejected'
  handledAt?: string
}

export async function requestSubscriptionPayment(input: { plan: 'standard' | 'pro'; months: number; method: BillingMethod; note: string }): Promise<void> {
  const { error } = await getClient().rpc('request_subscription_payment', { p_plan: input.plan, p_months: input.months, p_method: input.method, p_note: input.note })
  fail(error)
}

// Payme orqali to'lash: buyurtma (summa serverda hisoblanadi) — id va summa (tiyin)
export async function createBillingOrder(plan: 'standard' | 'pro', months: number): Promise<{ id: number; amount: number }> {
  const { data, error } = await getClient().rpc('create_billing_order', { p_plan: plan, p_months: months })
  fail(error)
  const [row] = (data ?? []) as Row[]
  if (!row) throw new Error('Buyurtma yaratilmadi')
  return { id: Number(row.id), amount: Number(row.amount) }
}

export async function myBillingRequests(): Promise<BillingRequest[]> {
  const { data, error } = await getClient().rpc('my_billing_requests')
  fail(error)
  return ((data ?? []) as Row[]).map((r) => ({
    id: Number(r.id),
    createdAt: String(r.created_at),
    plan: r.plan as BillingRequest['plan'],
    months: Number(r.months),
    method: r.method as BillingMethod,
    status: r.status as BillingRequest['status'],
    ...(r.handled_at ? { handledAt: String(r.handled_at) } : {}),
  }))
}

// ===== Kunlik avtomatik zaxira (serverda, 7 kun) =====
export interface CloudBackupInfo {
  id: number
  createdAt: string
  sizeBytes: number
  rows: number
}

export async function listBackups(): Promise<CloudBackupInfo[]> {
  const { data, error } = await getClient().rpc('list_backups')
  fail(error)
  return ((data ?? []) as Row[]).map((r) => ({ id: Number(r.id), createdAt: String(r.created_at), sizeBytes: Number(r.size_bytes) || 0, rows: Number(r.rows) || 0 }))
}

// Server nusxasi (jadval qatorlari) -> ilova ma'lumoti (savatchadagilarsiz) — JSON zaxira fayli uchun
export function backupToData(payload: unknown): StoredData {
  const p = (typeof payload === 'object' && payload !== null ? payload : {}) as Record<string, unknown>
  const rows = (key: string) => (Array.isArray(p[key]) ? (p[key] as Row[]) : [])
  const active = (key: string) => rows(key).filter((r) => !r.deleted_at)
  return {
    customers: active('customers').map(rowToCustomer),
    transactions: active('transactions').filter(isLiveTransactionRow).map(rowToTransaction),
    courses: active('courses').map(rowToCourse),
    settings: sanitizeSettings(p.settings),
    teachers: active('teachers').map(rowToTeacher),
    groups: active('groups').map(rowToGroup),
    enrollments: active('enrollments').map(rowToEnrollment),
    attendance: rows('attendance').map(rowToAttendance),
    lessonExceptions: rows('lesson_exceptions').map(rowToException),
    exams: rows('exams').map(rowToExam),
    branches: rows('branches').map(rowToBranch),
  }
}

export async function fetchBackup(id: number): Promise<StoredData> {
  const { data, error } = await getClient().rpc('backup_data', { p_id: id })
  fail(error)
  return backupToData(data)
}

const UPSERT_CHUNK = 500
// O'chirish so'rovida id'lar URL'da (?id=in.(...)) ketadi — juda uzun URL (414) bo'lmasin: 150 tadan
const DELETE_CHUNK = 150

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

import { SyncConflictError } from './syncConflict'
export { SyncConflictError }

// ===== Realtime: boshqa xodimlar o'zgarishlari darhol =====
// Jadval o'zgarishi (Supabase Realtime, RLS bo'yicha — faqat xodim ko'ra oladigan qatorlar) -> ilova ro'yxatiga.
// removeId — o'chirilgan (savatchaga) yoki bekor qilingan yozuv; refresh — to'liq yangilash kerak (sozlamalar)
export type RemoteChange = { key: ListKey; upsert: { id: string } } | { key: ListKey; removeId: string } | { refresh: true }

const REALTIME_TABLES: ReadonlyArray<readonly [table: string, key: ListKey, map: (r: Row) => { id: string }, softDelete: boolean]> = [
  ['customers', 'customers', rowToCustomer, true],
  ['transactions', 'transactions', rowToTransaction, true],
  ['courses', 'courses', rowToCourse, true],
  ['teachers', 'teachers', rowToTeacher, true],
  ['groups', 'groups', rowToGroup, true],
  ['enrollments', 'enrollments', rowToEnrollment, true],
  ['attendance', 'attendance', rowToAttendance, false],
  ['lesson_exceptions', 'lessonExceptions', rowToException, false],
  ['exams', 'exams', rowToExam, false],
  ['branches', 'branches', rowToBranch, false],
]

// Qator -> o'zgarish (sof funksiya, testlanadi). Boshqa markaz qatori (DELETE'da filtr ishlamaydi) — null
export function remoteChange(org: string, table: string, event: string, row: Row | null, old: Row | null): RemoteChange | null {
  const spec = REALTIME_TABLES.find(([name]) => name === table)
  if (!spec) return null
  const [, key, map, softDelete] = spec
  if (event === 'DELETE') {
    if (!old || String(old.organization_id ?? '') !== org || old.id === undefined) return null
    return { key, removeId: String(old.id) }
  }
  if (!row || String(row.organization_id ?? '') !== org) return null
  if ((softDelete && row.deleted_at) || (table === 'transactions' && !isLiveTransactionRow(row))) return { key, removeId: String(row.id) }
  return { key, upsert: map(row) }
}

// role — o'qituvchi mijozlar jadvalini ko'rmaydi (ro'yxati teacher_roster'dan) — mijoz o'zgarishlari tinglanmaydi
// Realtime ishlamasa (eski server, tarmoq) — ilova odatdagi davriy yangilash bilan ishlayveradi
export function subscribeOrgChanges(org: string, role: Role, onChange: (change: RemoteChange) => void): () => void {
  try {
    return subscribeChannel(org, role, onChange)
  } catch {
    return () => undefined
  }
}

function subscribeChannel(org: string, role: Role, onChange: (change: RemoteChange) => void): () => void {
  const sb = getClient()
  const channel = sb.channel(`org-${org}`)
  for (const [table] of REALTIME_TABLES) {
    if (role === 'teacher' && (table === 'customers' || table === 'teachers')) continue
    channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `organization_id=eq.${org}` }, (payload) => {
      const change = remoteChange(org, table, payload.eventType, (payload.new ?? null) as Row | null, (payload.old ?? null) as Row | null)
      if (change) onChange(change)
    })
  }
  // Markaz sozlamalari yoki tarifi o'zgardi
  channel.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'organizations', filter: `id=eq.${org}` }, () => onChange({ refresh: true }))
  channel.subscribe()
  return () => {
    void sb.removeChannel(channel)
  }
}

const versionMs = (value: unknown): number | null => (typeof value === 'string' && value ? Date.parse(value) : null)

// Holat o'zgarishini serverga yuborish: yangi/o'zgarganlar — upsert, olib tashlanganlar — savatchaga (trash_move).
// O'zgargan yozuv uchun avval serverdagi updated_at oxirgi ma'lum versiya bilan solishtiriladi (optimistik qulf).
// Savatchada turgan id qayta paydo bo'lsa — tiklash (trash_restore)
export class CloudSync {
  private trashed: Set<string>
  private org: string
  // Serverdagi oxirgi ma'lum updated_at (o'z yozuvimizdan keyin trigger qo'ygan qiymat ham)
  private versions = new Map<string, number | null>()

  constructor(org: string, trash: readonly TrashEntry[]) {
    this.org = org
    this.trashed = new Set(trash.map((e) => `${e.kind}:${e.id}`))
  }

  // Serverdan yangilangan savatcha (boshqa xodim o'chirgan yozuvni tiklash ham trash_restore orqali bo'lsin)
  setTrash(trash: readonly TrashEntry[]) {
    this.trashed = new Set(trash.map((e) => `${e.kind}:${e.id}`))
  }

  private async serverVersions(table: string, ids: string[]): Promise<Map<string, number | null>> {
    const result = new Map<string, number | null>()
    for (const part of chunks(ids, DELETE_CHUNK)) {
      const { data, error } = await getClient().from(table).select('id, updated_at').eq('organization_id', this.org).in('id', part)
      fail(error)
      for (const row of (data ?? []) as Row[]) result.set(String(row.id), versionMs(row.updated_at))
    }
    return result
  }

  private async apply<T extends { id: string; updatedAt?: string }>(kind: TrashKind, changes: Changes<T>, toRow: (item: T, org: string, previous?: T) => Row, prev: readonly T[] = []) {
    const sb = getClient()
    const table = TABLES[kind]
    let conflicts: string[] = []
    if (changes.upserts.length) {
      const before = new Map(prev.map((item) => [item.id, item]))
      const updated = changes.upserts.filter((item) => before.has(item.id)).map((item) => item.id)
      if (updated.length) {
        const server = await this.serverVersions(table, updated)
        conflicts = updated.filter((id) => {
          if (!server.has(id)) return false
          // Ma'lum versiya: oxirgi o'z yozuvimizdan keyingi server qiymati yoki serverdan olingan holat (refresh)
          const current = server.get(id) ?? null
          return current !== null && current !== this.versions.get(`${kind}:${id}`) && current !== versionMs(before.get(id)?.updatedAt)
        })
      }
      const upserts = changes.upserts.filter((item) => !conflicts.includes(item.id))
      // Katta import (5000 qatorgacha) bitta so'rovga sig'masin: 500 tadan
      for (let i = 0; i < upserts.length; i += UPSERT_CHUNK) {
        const { error } = await sb.from(table).upsert(upserts.slice(i, i + UPSERT_CHUNK).map((item) => toRow(item, this.org, before.get(item.id))), { onConflict: 'organization_id,id' })
        fail(error)
      }
      // Yozilgandan keyingi server versiyasi (trigger updated_at ni o'zgartirgan bo'lishi mumkin)
      const written = upserts.filter((item) => before.has(item.id)).map((item) => item.id)
      if (written.length) for (const [id, version] of await this.serverVersions(table, written)) this.versions.set(`${kind}:${id}`, version)
      const restored = changes.upserts.filter((item) => this.trashed.has(`${kind}:${item.id}`)).map((item) => item.id)
      if (restored.length) {
        const { error: restoreError } = await sb.rpc('trash_restore', { p_table: table, p_ids: restored })
        fail(restoreError)
        for (const id of restored) this.trashed.delete(`${kind}:${id}`)
      }
    }
    if (changes.removedIds.length) {
      const { error } = await sb.rpc('trash_move', { p_table: table, p_ids: changes.removedIds })
      fail(error)
      for (const id of changes.removedIds) this.trashed.add(`${kind}:${id}`)
    }
    if (conflicts.length) throw new SyncConflictError(conflicts)
  }

  customers(prev: StoredData['customers'], next: StoredData['customers']) {
    return this.apply('customer', diffById(prev, next), (customer, org, previous) => {
      const row = customerToRow(customer, org)
      if (customer.stageHistory?.length && customer.stageHistory !== previous?.stageHistory) {
        const known = new Set(previous?.stageHistory?.map((entry) => entry.id))
        const changes = customer.stageHistory.filter((entry) => !known.has(entry.id))
        if (changes.length) row.stage_history = changes
      }
      return row
    }, prev)
  }

  transactions(prev: StoredData['transactions'], next: StoredData['transactions']) {
    return this.apply('transaction', diffById(prev, next), transactionToRow, prev)
  }

  courses(prev: StoredData['courses'], next: StoredData['courses']) {
    return this.apply('course', diffById(prev, next), courseToRow, prev)
  }

  // Savatchasiz jadvallar (davomat, bekor qilingan darslar): o'zgargani — upsert (noyob kalit bo'yicha), olib tashlangani — o'chiriladi
  private async plain<T extends { id: string }>(table: 'attendance' | 'lesson_exceptions' | 'branches' | 'exams', changes: Changes<T>, toRow: (item: T, org: string) => Row, conflict: string) {
    const sb = getClient()
    for (const part of chunks(changes.upserts, UPSERT_CHUNK)) {
      const { error } = await sb.from(table).upsert(part.map((item) => toRow(item, this.org)), { onConflict: conflict })
      fail(error)
    }
    for (const part of chunks(changes.removedIds, DELETE_CHUNK)) {
      const { error } = await sb.from(table).delete().eq('organization_id', this.org).in('id', part)
      fail(error)
    }
  }

  // v1.3: imtihon (ballari bilan) — savatchasiz, lekin optimistik qulf bilan: ikki xodim bir imtihonni bir vaqtda
  // o'zgartirsa, keyingisi oldingisining ustidan yozmaydi (SyncConflictError -> serverdagi holat yuklanadi)
  private async versionedPlain<T extends { id: string; updatedAt?: string }>(
    table: 'exams',
    changes: Changes<T>,
    toRow: (item: T, org: string) => Row,
    conflict: string,
    prev: readonly T[],
  ) {
    const before = new Map(prev.map((item) => [item.id, item]))
    const updated = changes.upserts.filter((item) => before.has(item.id)).map((item) => item.id)
    let conflicts: string[] = []
    if (updated.length) {
      const server = await this.serverVersions(table, updated)
      conflicts = updated.filter((id) => {
        if (!server.has(id)) return false
        const current = server.get(id) ?? null
        return current !== null && current !== this.versions.get(`${table}:${id}`) && current !== versionMs(before.get(id)?.updatedAt)
      })
    }
    const upserts = changes.upserts.filter((item) => !conflicts.includes(item.id))
    await this.plain(table, { upserts, removedIds: changes.removedIds }, toRow, conflict)
    // Server updated_at ni o'zi qo'yadi (trigger) — yangi yozuvlar uchun ham eslab qolinadi (keyingi tahrir konflikt emas)
    if (upserts.length) for (const [id, version] of await this.serverVersions(table, upserts.map((item) => item.id))) this.versions.set(`${table}:${id}`, version)
    if (conflicts.length) throw new SyncConflictError(conflicts)
  }

  // Onlayn to'lovlar (Payme/Click Edge Function'lari yozgan kirimlar): shu vaqtdan keyin o'zgarganlari
  async providerPayments(since: string): Promise<StoredData['transactions']> {
    const { data, error } = await getClient()
      .from('transactions')
      .select('*')
      .not('provider', 'is', null)
      .is('deleted_at', null)
      .gt('updated_at', since)
      .order('updated_at')
      .limit(500)
    fail(error)
    return ((data ?? []) as Row[]).filter(isLiveTransactionRow).map(rowToTransaction)
  }

  // DashboardContext: istalgan ro'yxat o'zgarishi
  list<K extends ListKey>(key: K, prev: StoredData[K], next: StoredData[K]): Promise<void> {
    switch (key) {
      case 'customers':
        return this.customers(prev as StoredData['customers'], next as StoredData['customers'])
      case 'transactions':
        return this.transactions(prev as StoredData['transactions'], next as StoredData['transactions'])
      case 'courses':
        return this.courses(prev as StoredData['courses'], next as StoredData['courses'])
      case 'teachers':
        return this.apply('teacher', diffById(prev as StoredData['teachers'], next as StoredData['teachers']), teacherToRow, prev as StoredData['teachers'])
      case 'groups':
        return this.apply('group', diffById(prev as StoredData['groups'], next as StoredData['groups']), groupToRow, prev as StoredData['groups'])
      case 'enrollments':
        return this.apply('enrollment', diffById(prev as StoredData['enrollments'], next as StoredData['enrollments']), enrollmentToRow, prev as StoredData['enrollments'])
      case 'attendance':
        return this.plain('attendance', diffById(prev as StoredData['attendance'], next as StoredData['attendance']), attendanceToRow, 'organization_id,group_id,customer_id,date')
      // Filial savatchaga tushmaydi: arxivlanadi yoki (ishlatilmagan bo'lsa) o'chiriladi
      case 'branches':
        return this.plain('branches', diffById(prev as StoredData['branches'], next as StoredData['branches']), branchToRow, 'organization_id,id')
      // Imtihon (ballari bilan) — bitta qator; o'chirilsa butunlay
      case 'exams':
        return this.versionedPlain('exams', diffById(prev as StoredData['exams'], next as StoredData['exams']), examToRow, 'organization_id,id', prev as StoredData['exams'])
      default:
        return this.plain(
          'lesson_exceptions',
          diffById(prev as StoredData['lessonExceptions'], next as StoredData['lessonExceptions']),
          exceptionToRow,
          'organization_id,group_id,date',
        )
    }
  }

  settings(next: Settings) {
    return saveSettings(this.org, next)
  }

  async purge(kind: TrashKind, ids: readonly string[]) {
    // Katta savatcha (masalan, bekor qilingan import) — bo'laklab: id'lar URL'da ketadi
    for (const part of chunks(ids, DELETE_CHUNK)) {
      const { error } = await getClient().from(TABLES[kind]).delete().eq('organization_id', this.org).in('id', part)
      fail(error)
      for (const id of part) this.trashed.delete(`${kind}:${id}`)
    }
  }
}

// ===== Jurnal =====
// Davomat, darslar va baholar uchun server trigger'i yo'q — ilova yozadi (20261130000004_audit_events.sql)
const CLIENT_EVENTS = new Set([
  'auth.login', 'auth.logout', 'auth.password', 'data.export', 'data.backup', 'session.revoke', 'reminder.sent', 'import.run', 'import.undo',
  'attendance.mark', 'lesson.cancel', 'lesson.restore', 'exam.save', 'exam.delete', 'grade.set',
])

export async function logEvent(action: string, summary: string, entityId?: string): Promise<void> {
  // Ma'lumot o'zgarishlari server triggerlari bilan yoziladi — ikki marta yozmaymiz
  if (!CLIENT_EVENTS.has(action)) return
  await getClient().rpc('log_event', { p_action: action, p_summary: summary.slice(0, 200), p_entity: entityId ?? null })
}

export async function listAudit(): Promise<AuditEntry[]> {
  // Oxirgi 3000 ta hodisa (sahifalab: server bir javobda 1000 tadan ko'p bermaydi)
  const all: Row[] = []
  for (let from = 0; from < 3000; from += PAGE_SIZE) {
    const { data: page, error } = await getClient().from('audit_log').select('*').order('at', { ascending: false }).range(from, from + PAGE_SIZE - 1)
    fail(error)
    all.push(...((page ?? []) as Row[]))
    if ((page ?? []).length < PAGE_SIZE) break
  }
  const data = all
  return ((data ?? []) as Row[]).map((r) => ({
    id: String(r.id),
    at: String(r.at),
    action: r.action as AuditEntry['action'],
    userId: String(r.user_id ?? ''),
    userName: String(r.user_name ?? ''),
    ...(r.role ? { role: r.role as Role } : {}),
    summary: String(r.summary ?? ''),
    ...(r.entity_id ? { entityId: String(r.entity_id) } : {}),
  }))
}

// ===== Ko'chirish (lokal / JSON -> bulut) =====
export async function importBackup(data: StoredData): Promise<{ customers: number; transactions: number; courses: number; groups?: number; enrollments?: number }> {
  const { data: result, error } = await getClient().rpc('import_backup', { p_data: data })
  fail(error)
  // v13: imtihonlar import_backup'dan keyin (guruhlar allaqachon serverda)
  const org = (await loadOwnProfile())?.organizationId
  if (org && data.exams.length) {
    for (const part of chunks(data.exams, UPSERT_CHUNK)) {
      const { error: examError } = await getClient().from('exams').upsert(part.map((e) => examToRow(e, org)), { onConflict: 'organization_id,id' })
      fail(examError)
    }
  }
  return result as { customers: number; transactions: number; courses: number; groups?: number; enrollments?: number }
}

export { diffById }
