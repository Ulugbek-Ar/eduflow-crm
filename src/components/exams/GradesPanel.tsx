import { useState } from 'react'
import type { FormEvent } from 'react'
import { useDashboard } from '../../context/useDashboard'
import { useConfirm } from '../../hooks/useConfirm'
import { useToday } from '../../hooks/useToday'
import { tr } from '../../i18n'
import { exportRows } from '../../services/export.service'
import type { ExportColumn, ExportFormat } from '../../services/export.service'
import type { Exam } from '../../types/exam.types'
import { isHomework } from '../../types/exam.types'
import { examAverage, formatScore, parseScore, studentAverage } from '../../utils/exams'
import { enrollmentActiveOn } from '../../utils/groups'
import { formatPercent } from '../../utils/format'
import { Button, IconButton } from '../ui/Button'
import { DateInput } from '../ui/DateInput'
import { Input } from '../ui/Input'
import './exams.css'

interface ExamDraft {
  id?: string
  title: string
  date: string
  maxScore: string
}

// Guruh kartasi → "Baholar": imtihonlar (ustunlar) × o'quvchilar (qatorlar). Katakka ball yoziladi (bo'sh — baho yo'q),
// Enter yoki katakdan chiqqanda saqlanadi. O'ng ustun — o'quvchi o'rtachasi (foiz), pastki qator — imtihon o'rtachasi
export function GradesPanel({ groupId }: { groupId: string }) {
  const { getGroup, exams, enrollments, getCustomerName, addExam, updateExam, removeExam, setGrade, canGrade, formatDate, settings, logExport } = useDashboard()
  const confirm = useConfirm()
  const today = useToday()
  const [draft, setDraft] = useState<ExamDraft | null>(null)
  const [error, setError] = useState('')
  const group = getGroup(groupId)
  if (!group) return null
  const editable = canGrade(group.id)
  const list = exams.filter((e) => e.groupId === group.id && !isHomework(e)).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
  // O'quvchilar: hozir guruhda yoki biror imtihonda bahosi bor (guruhdan ketgan bo'lsa ham tarix ko'rinsin)
  const graded = new Set(list.flatMap((e) => Object.keys(e.scores)))
  const members = [
    ...new Set(enrollments.filter((e) => e.groupId === group.id && (enrollmentActiveOn(e, today) || graded.has(e.customerId))).map((e) => e.customerId)),
  ].sort((a, b) => getCustomerName(a).localeCompare(getCustomerName(b)))

  // Jadval ko'rinishidagidek: o'quvchi × imtihon (ball), o'rtacha foiz
  const exportGrades = (format: ExportFormat) => {
    const columns: ExportColumn<string>[] = [
      { header: tr('O\'quvchi'), value: (id) => getCustomerName(id), width: 180 },
      ...list.map((exam) => ({
        header: `${exam.title} (${formatDate(exam.date)}, max ${formatScore(exam.maxScore)})`,
        value: (id: string) => exam.scores[id] ?? '',
        type: 'number' as const,
        width: 110,
      })),
      { header: tr('O\'rtacha, %'), value: (id) => {
        const average = studentAverage(list, id)
        return average === null ? '' : Math.round(average * 10) / 10
      }, type: 'number', width: 90 },
    ]
    exportRows(`baholar-${group.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}`, members, columns, format, { delimiter: settings.csvDelimiter, sheetName: tr('Baholar') })
    logExport(`${tr('Baholar')}: ${group.name} — ${format === 'csv' ? 'CSV' : 'Excel'}`)
  }

  const openNew = () => {
    setError('')
    setDraft({ title: '', date: today, maxScore: list.at(-1) ? String(list.at(-1)?.maxScore) : '100' })
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!draft) return
    const maxScore = Number(draft.maxScore.replace(',', '.'))
    if (!draft.title.trim()) return setError(tr('Imtihon nomini kiriting'))
    if (!(maxScore > 0 && maxScore <= 1000)) return setError(tr('Eng yuqori ball 1 dan 1000 gacha bo\'lishi kerak'))
    if (draft.id) updateExam(draft.id, { title: draft.title, date: draft.date, maxScore })
    else addExam({ groupId: group.id, title: draft.title, date: draft.date, maxScore })
    setDraft(null)
  }

  const remove = async (exam: Exam) => {
    const ok = await confirm({
      title: tr('Imtihonni o\'chirish'),
      message: tr('"{0}" va undagi {1} ta baho o\'chiriladi.', { 0: exam.title, 1: Object.keys(exam.scores).length }),
      confirmLabel: tr('O\'chirish'),
    })
    if (ok) removeExam(exam.id)
  }

  const commit = (exam: Exam, customerId: string, input: HTMLInputElement) => {
    const parsed = parseScore(input.value)
    const current = exam.scores[customerId]
    if (parsed === undefined) {
      input.value = current === undefined ? '' : formatScore(current)
      return
    }
    if ((parsed ?? undefined) === current) return
    if (!setGrade(exam.id, customerId, parsed)) input.value = current === undefined ? '' : formatScore(current)
  }

  return (
    <div className="grades">
      <div className="grades-head">
        <p className="muted">
          {list.length === 0 ? tr('Hali imtihon yo\'q.') : tr('{0} ta imtihon · o\'rtacha — foizda (har imtihon teng og\'irlikda)', { 0: list.length })}
        </p>
        <span className="grades-actions">
          {list.length > 0 && members.length > 0 && (
            <>
              <Button size="sm" variant="ghost" icon="download" onClick={() => exportGrades('csv')}>
                CSV
              </Button>
              <Button size="sm" variant="ghost" icon="sheet" onClick={() => exportGrades('xls')}>
                Excel
              </Button>
            </>
          )}
          {editable && !draft && (
            <Button size="sm" icon="plus" onClick={openNew}>
              {tr('Imtihon qo\'shish')}
            </Button>
          )}
        </span>
      </div>

      {draft && (
        <form className="grades-form" onSubmit={save} aria-label={draft.id ? tr('Imtihonni tahrirlash') : tr('Yangi imtihon')}>
          <Input label={tr('Nomi')} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={tr('Masalan: Oylik nazorat 1')} required autoFocus />
          <DateInput label={tr('Sana')} value={draft.date} onChange={(date) => setDraft({ ...draft, date })} format={settings.dateFormat} required />
          <Input label={tr('Eng yuqori ball')} inputMode="decimal" value={draft.maxScore} onChange={(e) => setDraft({ ...draft, maxScore: e.target.value })} required />
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="grades-form-actions">
            <Button variant="ghost" onClick={() => setDraft(null)}>
              {tr('Bekor qilish')}
            </Button>
            <Button type="submit">{tr('Saqlash')}</Button>
          </div>
        </form>
      )}

      {list.length > 0 && members.length === 0 && <p className="muted">{tr('Guruhda o\'quvchi yo\'q.')}</p>}

      {list.length > 0 && members.length > 0 && (
        <div className="att-scroll">
          <table className="att-grid grades-grid" aria-label={tr('Baholar: {0}', { 0: group.name })}>
            <thead>
              <tr>
                <th scope="col" className="att-name">
                  {tr('O\'quvchi')}
                </th>
                {list.map((exam) => (
                  <th key={exam.id} scope="col">
                    <span className="grades-exam">
                      <strong>{exam.title}</strong>
                      <small>
                        {formatDate(exam.date)} · {tr('max {0}', { 0: formatScore(exam.maxScore) })}
                      </small>
                      {editable && (
                        <span className="grades-exam-actions">
                          <IconButton
                            icon="edit"
                            label={tr('Tahrirlash: {0}', { 0: exam.title })}
                            onClick={() => {
                              setError('')
                              setDraft({ id: exam.id, title: exam.title, date: exam.date, maxScore: String(exam.maxScore) })
                            }}
                          />
                          <IconButton icon="trash" label={tr('O\'chirish: {0}', { 0: exam.title })} onClick={() => remove(exam)} />
                        </span>
                      )}
                    </span>
                  </th>
                ))}
                <th scope="col">{tr('O\'rtacha')}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((customerId) => {
                const name = getCustomerName(customerId)
                const average = studentAverage(list, customerId)
                return (
                  <tr key={customerId}>
                    <th scope="row" className="att-name">
                      {name}
                    </th>
                    {list.map((exam) => {
                      const score = exam.scores[customerId]
                      return (
                        <td key={exam.id}>
                          {editable ? (
                            <input
                              key={`${exam.id}:${score ?? ''}`}
                              className="grade-input"
                              inputMode="decimal"
                              defaultValue={score === undefined ? '' : formatScore(score)}
                              aria-label={tr('{0} — {1} bali', { 0: name, 1: exam.title })}
                              onBlur={(e) => commit(exam, customerId, e.currentTarget)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur()
                              }}
                            />
                          ) : (
                            <span>{score === undefined ? '—' : formatScore(score)}</span>
                          )}
                        </td>
                      )
                    })}
                    <td className="grades-avg">{average === null ? '—' : formatPercent(average)}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="att-name">
                  {tr('Guruh o\'rtachasi')}
                </th>
                {list.map((exam) => {
                  const average = examAverage(exam)
                  return (
                    <td key={exam.id} className="grades-avg">
                      {average === null ? '—' : formatPercent(average)}
                    </td>
                  )
                })}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}
