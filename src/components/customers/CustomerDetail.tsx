import { tr } from '../../i18n'
import { lazy, Suspense, useState } from 'react'
import { FUNNEL_STAGES, methodLabel, SOURCE_LABELS, STATUS_LABELS, TX_STATUS_LABELS } from '../../constants/navigation'
import type { CustomerStatus } from '../../types/customer.types'
import { useDashboard } from '../../context/useDashboard'
import { useAuditActor, useCan } from '../../hooks/useAuth'
import { useCloudOrgId } from '../../hooks/useCloudOrg'
import { useConfirm } from '../../hooks/useConfirm'
import { deleteCustomerMessage, getInitials } from '../../utils/customers'
import { attendanceRate, rateLabel, recordsFor } from '../../utils/attendance'
import { studentAverage } from '../../utils/exams'
import { customerEnrollments, ENROLLMENT_STATUS_LABELS, enrollmentMonthlyFee } from '../../utils/groups'
import { Badge } from '../ui/Badge'
import { cx } from '../../utils/cx'
import { customerDebt, last12Months, paymentPreset, studyMonthNumber } from '../../utils/debts'
import { formatDateTimeWith, formatNumber, formatPercent } from '../../utils/format'
import { CustomerCard } from '../print/CustomerCard'
import { PrintDocument } from '../print/PrintDocument'
import { Certificate } from '../print/Certificate'
import type { CertificateData } from '../print/Certificate'
import { Button, IconButton } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { issueCertificate } from '../../data/supabase'
import { routeHref } from '../../router'
import { useToast } from '../../hooks/useToast'

// Faqat bulutli rejimda va bot ulangan bo'lsa yuklanadi
const ParentBot = lazy(() => import('./ParentBot').then((m) => ({ default: m.ParentBot })))
const ParentLink = lazy(() => import('./ParentLink').then((m) => ({ default: m.ParentLink })))
const CertificateList = lazy(() => import('./CertificateList').then((m) => ({ default: m.CertificateList })))

export function CustomerDetail({ customerId }: { customerId: string }) {
  const { getCustomer, transactions, courses, groups, enrollments, attendance, exams, teachers, money, openModal, closeModal, deleteCustomer, updateCustomer, formatDate, settings, debtContext, getBranch } = useDashboard()
  const confirm = useConfirm()
  const toast = useToast()
  const can = useCan()
  const actor = useAuditActor()
  const cloudOrgId = useCloudOrgId()
  // Chop etish vaqti (bosilgan paytda) — kartada ko'rsatiladi
  const [printedAt, setPrintedAt] = useState<string | null>(null)
  // Sertifikat chop etiladigan o'qish (enrollment)
  const [certificate, setCertificate] = useState<CertificateData | null>(null)
  const customer = getCustomer(customerId)

  if (!customer) {
    return (
      <Modal title={tr('Mijoz topilmadi')} onClose={closeModal} variant="drawer">
        <p className="muted">{tr('Bu mijoz o\'chirilgan bo\'lishi mumkin.')}</p>
      </Modal>
    )
  }

  const payments = transactions
    .filter((t) => t.customerId === customer.id)
    .sort((a, b) => b.date.localeCompare(a.date))
  // Faqat "To'langan" kirimlar
  const totalPaid = payments.reduce((sum, t) => sum + (t.type === 'income' && t.status === 'paid' ? t.amount : 0), 0)
  const debt = customerDebt(customer, courses, transactions, undefined, debtContext)
  // Oylar jadvali — faqat guruhdagi o'qish bo'yicha (eskicha mijozda yo'q)
  const months = debt && debt.ledgers.length > 0 ? last12Months(debt) : []
  const course = courses.find((c) => c.name === customer.course)
  const studentEnrollments = customerEnrollments(customer.id, enrollments)
  // Eskicha "nechanchi oy" — guruhga yozilmagan mijozlar uchun
  const studyMonth = customer.status === 'paid' && studentEnrollments.length === 0 ? studyMonthNumber(customer) : null
  const finished = course && course.durationMonths > 0 && studyMonth !== null && studyMonth > course.durationMonths

  const handleDelete = async () => {
    const ok = await confirm({
      title: tr('Mijozni o\'chirish'),
      message: deleteCustomerMessage(customer, transactions, money),
      confirmLabel: tr('O\'chirish'),
    })
    if (ok) {
      deleteCustomer(customer.id)
      closeModal()
    }
  }

  return (
    <Modal
      title={customer.name}
      description={customer.course}
      onClose={closeModal}
      variant="drawer"
      footer={
        <>
          {can('customers.delete') && (
            <Button variant="danger" icon="trash" onClick={handleDelete}>
              {tr('O\'chirish')}
            </Button>
          )}
          <Button variant="ghost" icon="fileText" onClick={() => setPrintedAt(new Date().toISOString())}>
            {tr('Chop etish')}
          </Button>
          {can('customers.edit') && (
            <Button variant="ghost" icon="edit" onClick={() => openModal({ type: 'customer', payload: { id: customer.id } })}>
              {tr('Tahrirlash')}
            </Button>
          )}
          {can('payments.create') && (
            <Button
              icon="plus"
              onClick={() => openModal({ type: 'transaction', payload: { kind: 'income', customerId: customer.id, ...paymentPreset(debt) } })}
            >
              {tr('To\'lov')}
            </Button>
          )}
        </>
      }
    >
      <div className="profile-head">
        <span className="avatar avatar-lg">{getInitials(customer.name)}</span>
        <div>
          {/* Bosqich rangli tanlov ko'rinishida — badge vazifasini ham bajaradi */}
          <label className="stage-quick">
            <span className="sr-only">{tr('Bosqich')}</span>
            <select
            className={`status-select badge-${customer.status}`}
            value={customer.status}
            aria-label={tr('Bosqichni o\'zgartirish')}
            disabled={!can('customers.edit')}
            onChange={(e) => updateCustomer(customer.id, { status: e.target.value as CustomerStatus })}
          >
            {FUNNEL_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STATUS_LABELS[stage]}
              </option>
            ))}
            </select>
          </label>
          <p className="muted">{SOURCE_LABELS[customer.source]} {tr('orqali kelgan')}</p>
        </div>
      </div>

      <dl className="detail-list">
        <div>
          <dt>{tr('Telefon')}</dt>
          <dd>
            <a href={`tel:${customer.phone.replace(/\s/g, '')}`}>{customer.phone}</a>
          </dd>
        </div>
        <div>
          <dt>{tr('Email')}</dt>
          <dd>{customer.email ? <a href={`mailto:${customer.email}`}>{customer.email}</a> : '—'}</dd>
        </div>
        <div>
          <dt>{tr('Qo\'shilgan')}</dt>
          <dd>{formatDate(customer.createdAt)}</dd>
        </div>
        {customer.branchId && getBranch(customer.branchId) && (
          <div>
            <dt>{tr('Filial')}</dt>
            <dd>{getBranch(customer.branchId)?.name}</dd>
          </div>
        )}
        <div>
          <dt>{tr('Yangilangan')}</dt>
          <dd>{customer.updatedAt ? formatDate(customer.updatedAt) : '—'}</dd>
        </div>
        {customer.paidAt && (
          <div>
            <dt>{tr('To\'lov qildi')}</dt>
            <dd>{formatDate(customer.paidAt)}</dd>
          </div>
        )}
        {course && studyMonth !== null && (
          <div>
            <dt>{tr('O\'qish')}</dt>
            <dd>
              {finished
                ? tr('Tugagan ({0} oy)', { 0: course.durationMonths })
                : course.durationMonths > 0
                  ? tr('{0}-oy / {1}', { 0: studyMonth, 1: course.durationMonths })
                  : tr('{0}-oy (muddatsiz)', { 0: studyMonth })}
            </dd>
          </div>
        )}
        {customer.note && (
          <div className="detail-wide">
            <dt>{tr('Izoh')}</dt>
            <dd>{customer.note}</dd>
          </div>
        )}
      </dl>

      {can('customers.view') && (
        <section aria-labelledby="customer-stages-title">
          <h3 id="customer-stages-title" className="detail-subtitle">{tr('Sotuv bosqichlari tarixi')}</h3>
          {customer.stageHistory?.length ? (
            <ol className="student-groups">
              {customer.stageHistory.slice().reverse().map((entry) => (
                <li key={entry.id}>
                  <span>
                    <strong>{STATUS_LABELS[entry.from]} → {STATUS_LABELS[entry.to]}</strong><br />
                    <small className="muted"><time dateTime={entry.at}>{formatDateTimeWith(entry.at, settings.dateFormat)}</time> · {entry.userName || tr("Xodim ko'rsatilmagan")}</small>
                  </span>
                </li>
              ))}
            </ol>
          ) : <p className="small-note muted">{tr("Bosqich o'zgarishlari hali qayd etilmagan.")}</p>}
        </section>
      )}

      {cloudOrgId && settings.telegramBot && (can('payments.create') || can('customers.edit')) && (
        <Suspense fallback={null}>
          <ParentBot customerId={customer.id} name={customer.name} bot={settings.telegramBot} />
        </Suspense>
      )}

      {cloudOrgId && can('customers.edit') && (
        <Suspense fallback={null}>
          <ParentLink customerId={customer.id} name={customer.name} />
          <CertificateList customerId={customer.id} formatDate={formatDate} />
        </Suspense>
      )}

      {studentEnrollments.length > 0 && (
        <>
          <h3 className="detail-subtitle">{tr('Guruhlari')}</h3>
          <ul className="student-groups">
            {studentEnrollments.map((e) => {
              const group = groups.find((g) => g.id === e.groupId)
              const groupCourse = courses.find((c) => c.id === group?.courseId)
              const rate = attendanceRate(recordsFor(attendance, { customerId: customer.id, groupId: e.groupId }))
              // v13: shu guruh imtihonlari bo'yicha o'rtacha baho (foizda)
              const grade = studentAverage(exams.filter((x) => x.groupId === e.groupId && x.kind !== 'homework'), customer.id)
              const balance = debt?.ledgers.find((l) => l.enrollment.id === e.id)?.balance ?? 0
              return (
                <li key={e.id}>
                  <div>
                    {group && can('groups.view') ? (
                      <button type="button" className="link-btn" onClick={() => openModal({ type: 'groupDetail', payload: { id: group.id } })}>
                        {group.name}
                      </button>
                    ) : (
                      <strong>{group?.name ?? tr('O\'chirilgan guruh')}</strong>
                    )}
                    <small className="muted cell-block">
                      {tr('{0} dan', { 0: formatDate(`${e.startDate}T12:00:00`) })}
                      {e.endDate && e.status !== 'active' ? ` · ${tr('{0} gacha', { 0: formatDate(`${e.endDate}T12:00:00`) })}` : ''}
                      {' · '}
                      {money(enrollmentMonthlyFee(e, groupCourse))}
                      {tr('/oy')}
                    </small>
                  </div>
                  <span className="student-group-stats">
                    <Badge tone={e.status === 'active' ? 'paid' : e.status === 'paused' ? 'thinking' : 'neutral'}>{ENROLLMENT_STATUS_LABELS[e.status]}</Badge>
                    <span className="muted">{tr('Davomat: {0}', { 0: rateLabel(rate) })}</span>
                    {grade !== null && <span className="muted">{tr('Baho: {0}', { 0: formatPercent(grade) })}</span>}
                    <IconButton
                      icon="fileText"
                      label={tr('Sertifikat: {0}', { 0: group?.name ?? '' })}
                      onClick={() => {
                        const data: CertificateData = {
                          studentName: customer.name,
                          courseName: groupCourse?.name ?? group?.name ?? '',
                          groupName: group?.name ?? '',
                          startDate: e.startDate,
                          endDate: e.endDate,
                          attendance: rate,
                          grade,
                          teacherName: teachers.find((t) => t.id === group?.teacherId)?.name,
                          number: `${new Date().getFullYear()}-${e.id.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase()}`,
                          issuedAt: new Date().toISOString(),
                        }
                        // Bulut: sertifikat ro'yxatga yoziladi va tekshirish kodi oladi (/verify?c=...)
                        if (!cloudOrgId || !can('customers.edit')) return setCertificate(data)
                        issueCertificate({ customerId: customer.id, student: data.studentName, course: data.courseName, group: data.groupName, start: e.startDate, end: e.endDate })
                          .then((code) => setCertificate({ ...data, number: code, verifyUrl: `${window.location.origin}${routeHref('verify')}?c=${code}` }))
                          .catch(() => {
                            toast.error(tr('Tekshirish kodi olinmadi (internet?) — sertifikat kodsiz chop etiladi'))
                            setCertificate(data)
                          })
                      }}
                    />
                    {balance !== 0 && (
                      <span className={balance < 0 ? 'text-danger strong' : 'text-success'}>
                        {balance < 0 ? tr('Qarz: {0}', { 0: money(-balance) }) : tr('Avans: {0}', { 0: money(balance) })}
                      </span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <div className="detail-total">
        <span>{tr('Jami to\'lagan')}</span>
        <strong className="text-success">{money(totalPaid)}</strong>
      </div>

      {debt && (
        <div className={debt.debt > 0 ? 'detail-total is-debt' : 'detail-total'}>
          <span>
            {debt.ledgers.length > 0 ? (
              tr('O\'qish boshidan: kutilgan {0}, to\'langan {1}', { 0: money(debt.expected), 1: money(debt.paid) })
            ) : (
              <>
                {tr('Joriy oy: kutilgan')} {money(debt.expected)}
                {tr(', to\'langan')} {money(debt.paid)}
              </>
            )}
          </span>
          <strong className={debt.debt > 0 ? 'text-danger nowrap' : 'text-success nowrap'}>
            {debt.debt > 0 ? tr('Qarz: {0}', { 0: money(debt.debt) }) : debt.advance > 0 ? tr('Avans: {0}', { 0: money(debt.advance) }) : tr('Qarz yo\'q')}
          </strong>
        </div>
      )}

      {months.length > 0 && (
        <>
          <h3 className="detail-subtitle">{tr('Oylar bo\'yicha (oxirgi 12 oy)')}</h3>
          <table className="ledger-table">
            <thead>
              <tr>
                <th scope="col">{tr('Oy')}</th>
                <th scope="col">{tr('Kutilgan')}</th>
                <th scope="col">{tr('To\'langan')}</th>
                <th scope="col">{tr('Balans')}</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.period}>
                  <th scope="row">
                    {`${m.period.slice(5, 7)}.${m.period.slice(0, 4)}`}
                    {!m.due && <span aria-label={tr('to\'lov muddati hali kelmagan')}> *</span>}
                  </th>
                  <td>{formatNumber(m.expected)}</td>
                  <td>{formatNumber(m.paid)}</td>
                  <td className={cx(m.balance < 0 && 'text-danger', m.balance > 0 && 'text-success')}>
                    {m.balance > 0 ? '+' : ''}
                    {formatNumber(m.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small-note muted">
            {tr('Summalar: {0}. Balans — o\'qish boshidan shu oy oxirigacha to\'langan minus kutilgan (minus — qarz, plyus — avans).', { 0: settings.currency === 'USD' ? 'USD' : tr('so\'m') })}
            {months.some((m) => !m.due) && ` ${tr('* — to\'lov muddati hali kelmagan, qarzga kirmaydi.')}`}
          </p>
        </>
      )}

      <h3 className="detail-subtitle">{tr('To\'lovlar tarixi')}</h3>
      {payments.length === 0 ? (
        <p className="muted">{tr('Hali to\'lov qayd etilmagan.')}</p>
      ) : (
        <ul className="payment-list">
          {payments.map((t) => (
            <li key={t.id}>
              <div>
                <strong>{t.note || tr('To\'lov')}</strong>
                <small className="muted">
                  {formatDate(t.date)} · {methodLabel(t)} · {TX_STATUS_LABELS[t.status]}
                </small>
              </div>
              <span className={t.status !== 'paid' ? 'muted' : t.type === 'income' ? 'text-success' : 'text-danger'}>
                {t.type === 'income' ? '+' : '−'}
                {money(t.amount)}
              </span>
              {t.type === 'income' && (
                <IconButton icon="receipt" label={tr('Chek: {0}, {1}', { 0: formatDate(t.date), 1: money(t.amount) })} onClick={() => openModal({ type: 'receipt', payload: { id: t.id } })} />
              )}
            </li>
          ))}
        </ul>
      )}
      {certificate && (
        <PrintDocument size="a4-landscape" onDone={() => setCertificate(null)}>
          <Certificate data={certificate} settings={settings} />
        </PrintDocument>
      )}
      {printedAt && (
        <PrintDocument size="a4" onDone={() => setPrintedAt(null)}>
          <CustomerCard
            customer={customer}
            payments={payments}
            debt={debt}
            totalPaid={totalPaid}
            settings={settings}
            money={money}
            printedBy={actor?.userName ?? ''}
            printedAt={printedAt}
          />
        </PrintDocument>
      )}
    </Modal>
  )
}
