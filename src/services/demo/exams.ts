// Demo markaz imtihonlari: har faol guruhda oxirgi 2 oyning oylik nazorati (IELTS — "Mock test", 9 ball tizimi) va
// bitta kelasi haftaga rejalashtirilgan (hali baholanmagan). Ballar deterministik (Rng), o'quvchining o'sha kuni
// guruhda bo'lgan-bo'lmaganiga qarab
import type { Exam } from '../../types/exam.types'
import type { Enrollment, Group } from '../../types/group.types'
import { addDays, dayString, enrollmentActiveOn } from '../../utils/groups'
import { Rng } from './prng'

export function demoExams(groups: readonly Group[], enrollments: readonly Enrollment[], now: Date): Exam[] {
  const today = dayString(now)
  const rng = new Rng(`exams-${today}`)
  const exams: Exam[] = []
  for (const group of groups.filter((g) => g.status === 'active')) {
    const ielts = /IELTS/i.test(group.name)
    const maxScore = ielts ? 9 : 100
    const title = (n: number) => (ielts ? `Mock test ${n}` : `Oylik nazorat ${n}`)
    const dates = [addDays(today, -38), addDays(today, -10)]
    dates.forEach((date, index) => {
      const scores: Record<string, number> = {}
      for (const e of enrollments.filter((x) => x.groupId === group.id && enrollmentActiveOn(x, date))) {
        // Har o'quvchi o'z darajasida (barqaror), ikkinchi imtihonda biroz o'sish; ~8% kelmagan
        if (rng.chance(0.08)) continue
        const base = new Rng(`level-${e.customerId}`).int(55, 92) / 100
        const value = Math.min(1, base + index * 0.04 + (rng.int(-6, 6) / 100))
        scores[e.customerId] = ielts ? Math.round(value * 9 * 2) / 2 : Math.round(value * 100)
      }
      exams.push({ id: `ex-${group.id}-${index + 1}`, groupId: group.id, title: title(index + 1), date, maxScore, scores, createdAt: `${date}T08:00:00.000Z` })
    })
    exams.push({ id: `ex-${group.id}-3`, groupId: group.id, title: title(3), date: addDays(today, 6), maxScore, scores: {}, createdAt: now.toISOString() })
    // Uy vazifalari: o'tgan haftaniki (ko'pchilik bajargan) va ertagacha
    const members = enrollments.filter((x) => x.groupId === group.id && enrollmentActiveOn(x, today)).map((x) => x.customerId)
    const done = Object.fromEntries(members.filter(() => rng.chance(0.8)).map((id) => [id, 1]))
    exams.push({ id: `hw-${group.id}-1`, groupId: group.id, title: 'Uy vazifasi: 1-mavzu mashqlari', date: addDays(today, -5), maxScore: 1, scores: done, createdAt: `${addDays(today, -8)}T08:00:00.000Z`, kind: 'homework', note: 'Darslikdagi 1–10 mashqlar' })
    exams.push({ id: `hw-${group.id}-2`, groupId: group.id, title: 'Uy vazifasi: 2-mavzu', date: addDays(today, 1), maxScore: 1, scores: {}, createdAt: now.toISOString(), kind: 'homework', note: 'Yangi so\'zlarni yodlash va 3 ta gap tuzish' })
  }
  return exams
}
