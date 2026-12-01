import { useState } from 'react'
import type { FormEvent } from 'react'
import { useDashboard } from '../../context/useDashboard'
import { useConfirm } from '../../hooks/useConfirm'
import { useToday } from '../../hooks/useToday'
import { tr } from '../../i18n'
import { isHomework } from '../../types/exam.types'
import type { Exam } from '../../types/exam.types'
import { addDays, enrollmentActiveOn } from '../../utils/groups'
import { Button, IconButton } from '../ui/Button'
import { DateInput } from '../ui/DateInput'
import { Input, Textarea } from '../ui/Input'
import './exams.css'

// Guruh kartasi → "Uy vazifalari": vazifa (nomi, matni, muddati) va kim bajargani (belgilash). Imtihon bilan bir xil
// saqlanadi (exams, kind = 'homework'): o'qituvchi faqat o'z guruhida; ota-ona kabinetida ko'rinadi
export function HomeworkPanel({ groupId }: { groupId: string }) {
  const { getGroup, exams, enrollments, getCustomerName, addExam, removeExam, setGrade, canGrade, formatDate, settings } = useDashboard()
  const confirm = useConfirm()
  const today = useToday()
  const [draft, setDraft] = useState<{ title: string; note: string; date: string } | null>(null)
  const [error, setError] = useState('')
  const group = getGroup(groupId)
  if (!group) return null
  const editable = canGrade(group.id)
  const list = exams.filter((e) => e.groupId === group.id && isHomework(e)).sort((a, b) => b.date.localeCompare(a.date))
  const members = [...new Set(enrollments.filter((e) => e.groupId === group.id && enrollmentActiveOn(e, today)).map((e) => e.customerId))].sort((a, b) =>
    getCustomerName(a).localeCompare(getCustomerName(b)),
  )

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!draft) return
    if (!draft.title.trim()) return setError(tr('Vazifa nomini kiriting'))
    addExam({ groupId: group.id, title: draft.title, date: draft.date, maxScore: 1, kind: 'homework', note: draft.note })
    setDraft(null)
  }

  const remove = async (hw: Exam) => {
    const ok = await confirm({ title: tr('Vazifani o\'chirish'), message: tr('"{0}" o\'chiriladi.', { 0: hw.title }), confirmLabel: tr('O\'chirish') })
    if (ok) removeExam(hw.id)
  }

  return (
    <div className="grades">
      <div className="grades-head">
        <p className="muted">{list.length === 0 ? tr('Hali vazifa berilmagan.') : tr('{0} ta vazifa', { 0: list.length })}</p>
        {editable && !draft && (
          <Button
            size="sm"
            icon="plus"
            onClick={() => {
              setError('')
              setDraft({ title: '', note: '', date: addDays(today, 2) })
            }}
          >
            {tr('Vazifa berish')}
          </Button>
        )}
      </div>

      {draft && (
        <form className="grades-form" onSubmit={save} aria-label={tr('Yangi vazifa')}>
          <Input label={tr('Nomi')} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={tr('Masalan: 5-dars mashqlari')} required autoFocus />
          <DateInput label={tr('Muddati')} value={draft.date} onChange={(date) => setDraft({ ...draft, date })} format={settings.dateFormat} required />
          <Textarea label={tr('Vazifa matni (ixtiyoriy)')} value={draft.note} maxLength={2000} rows={3} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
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

      <ul className="homework-list">
        {list.map((hw) => {
          const done = members.filter((id) => hw.scores[id] === 1).length
          const overdue = hw.date < today
          return (
            <li key={hw.id} className="card homework-item">
              <div className="homework-head">
                <div>
                  <strong>{hw.title}</strong>
                  <small className={overdue ? 'muted' : 'text-warning'}>
                    {' '}
                    · {tr('Muddati: {0}', { 0: formatDate(`${hw.date}T12:00:00`) })} · {tr('Bajardi: {0} / {1}', { 0: done, 1: members.length })}
                  </small>
                </div>
                {editable && <IconButton icon="trash" label={tr('O\'chirish: {0}', { 0: hw.title })} onClick={() => remove(hw)} />}
              </div>
              {hw.note && <p className="homework-note">{hw.note}</p>}
              {members.length > 0 && (
                <div className="homework-students" role="group" aria-label={tr('Kim bajardi: {0}', { 0: hw.title })}>
                  {members.map((id) => (
                    <label key={id} className="check-field">
                      <input type="checkbox" checked={hw.scores[id] === 1} disabled={!editable} onChange={(e) => setGrade(hw.id, id, e.target.checked ? 1 : null)} />
                      <span>{getCustomerName(id)}</span>
                    </label>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
