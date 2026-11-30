import { describe, expect, it } from 'vitest'
import type { Exam } from '../types/exam.types'
import { examAverage, formatScore, parseScore, studentAverage } from './exams'

const exam = (id: string, maxScore: number, scores: Record<string, number>): Exam => ({ id, groupId: 'g1', title: id, date: '2026-11-01', maxScore, scores, createdAt: '2026-11-01T00:00:00.000Z' })

describe('Baholar hisobi', () => {
  it('o\'quvchi o\'rtachasi — foizlarda, har imtihon teng og\'irlikda (9 va 100 ballik aralash)', () => {
    const exams = [exam('mock', 9, { c1: 6.3, c2: 9 }), exam('test', 100, { c1: 80 }), exam('kelasi', 100, {})]
    // c1: 70% va 80% -> 75%
    expect(studentAverage(exams, 'c1')).toBeCloseTo(75, 6)
    expect(studentAverage(exams, 'c2')).toBe(100)
    expect(studentAverage(exams, 'c3')).toBeNull()
  })

  it('imtihon o\'rtachasi; baholanmagan — null', () => {
    expect(examAverage(exam('a', 100, { c1: 60, c2: 90 }))).toBe(75)
    expect(examAverage(exam('b', 100, {}))).toBeNull()
  })

  it('kiritish: bo\'sh — olib tashlash, vergul — nuqta, harf — xato', () => {
    expect(parseScore('')).toBeNull()
    expect(parseScore(' 7,5 ')).toBe(7.5)
    expect(parseScore('85')).toBe(85)
    expect(parseScore('-3')).toBeUndefined()
    expect(parseScore('abc')).toBeUndefined()
    expect(formatScore(7.5)).toBe('7.5')
    expect(formatScore(85)).toBe('85')
  })
})
