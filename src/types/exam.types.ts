// Imtihon va baholar (v13): guruh imtihoni (nazorat ishi, test, oylik imtihon) va har o'quvchi bali.
// Ballar imtihon ichida (o'quvchi id -> ball): bitta imtihon — bitta yozuv (bulutda optimistik qulf bilan)
export interface Exam {
  id: string
  groupId: string
  title: string
  // 'YYYY-MM-DD'
  date: string
  // Eng yuqori ball (masalan, 100 yoki IELTS uchun 9)
  maxScore: number
  // O'quvchi (mijoz) id -> ball (0 … maxScore). Kelmagan / baholanmagan — kalit yo'q
  scores: Record<string, number>
  createdAt: string
  updatedAt?: string
}

export type ExamInput = Pick<Exam, 'groupId' | 'title' | 'date' | 'maxScore'>
