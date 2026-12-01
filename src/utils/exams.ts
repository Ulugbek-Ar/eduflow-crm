// Baholar hisobi (v13). Foiz — ball / eng yuqori ball × 100; o'rtacha — baholangan imtihonlar foizlarining o'rtachasi
// (har imtihon teng og'irlikda: 9 ballik IELTS va 100 ballik test aralashsa ham to'g'ri)
import type { Exam } from '../types/exam.types'

export function scorePercent(score: number, maxScore: number): number {
  return maxScore > 0 ? (score / maxScore) * 100 : 0
}

const mean = (values: readonly number[]): number | null => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null)

// O'quvchining o'rtacha foizi (baholanmagan imtihonlar hisobga kirmaydi); bahosi yo'q — null
export function studentAverage(exams: readonly Exam[], customerId: string): number | null {
  return mean(exams.flatMap((e) => (customerId in e.scores ? [scorePercent(e.scores[customerId], e.maxScore)] : [])))
}

// Imtihon bo'yicha guruh o'rtachasi (foiz)
export function examAverage(exam: Exam): number | null {
  return mean(Object.values(exam.scores).map((s) => scorePercent(s, exam.maxScore)))
}

// Ballni ko'rsatish: 7.5 / 9, 85 / 100
export function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1)
}

// Kiritilgan matn -> ball: bo'sh — null (baho olib tashlanadi), vergul ham nuqta; noto'g'ri — undefined
export function parseScore(text: string): number | null | undefined {
  const value = text.trim().replace(',', '.')
  if (!value) return null
  if (!/^\d+(\.\d+)?$/.test(value)) return undefined
  return Number(value)
}
