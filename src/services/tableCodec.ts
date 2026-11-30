// Yozuvlar ro'yxatini brauzer xotirasida ixcham saqlash (lokal rejim, hozircha — to'lovlar). Maydon nomlari bir marta
// yoziladi, takrorlanadigan qisqa matnlar (tur, usul, holat, mijoz, oy) lug'atga olinadi. Bir to'lov odatiy JSON'da
// ~256 belgi, ixchamda ~80. Faqat saqlash formati: ilova, zaxira (JSON) va bulut odatiy ro'yxat bilan ishlaydi.
//
// { "$tbl": 1, "k": ["id", "type", ...], "d": { "1": ["income", "expense"], ... }, "r": [["t1", 0, ...], ...] }
//   d — lug'atli ustunlar (qiymat — lug'atdagi o'rni); r — qatorlar (oxiridagi bo'sh maydonlar tushiriladi, o'rtadagisi — -1)

export interface CompactTable {
  $tbl: 1
  k: string[]
  d: Record<string, string[]>
  r: unknown[][]
}

const ABSENT = -1

export function isCompactTable(value: unknown): value is CompactTable {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<CompactTable>
  return v.$tbl === 1 && Array.isArray(v.k) && Array.isArray(v.r) && typeof v.d === 'object' && v.d !== null
}

// Kutilmagan qiymat (null, obyekt emas) bo'lsa — siqilmaydi, ro'yxat o'z holicha qaytadi (ma'lumot yo'qolmasin)
export function encodeTable(records: readonly unknown[]): CompactTable | unknown[] {
  const keys: string[] = []
  const index = new Map<string, number>()
  for (const r of records) {
    if (typeof r !== 'object' || r === null || Array.isArray(r)) return [...records]
    for (const [k, v] of Object.entries(r)) {
      if (v === null || v === undefined) return [...records]
      if (!index.has(k)) {
        index.set(k, keys.length)
        keys.push(k)
      }
    }
  }
  // Lug'atli ustun: faqat qisqa matnlar va noyob qiymatlar qatorlarning yarmidan kam bo'lsa
  const dicts = new Map<number, Map<string, number>>()
  keys.forEach((key, col) => {
    const values = new Set<string>()
    let allStrings = true
    let count = 0
    for (const r of records) {
      const v = (r as Record<string, unknown>)[key]
      if (v === undefined) continue
      count++
      if (typeof v !== 'string' || v.length > 80) {
        allStrings = false
        break
      }
      values.add(v)
    }
    if (allStrings && count > 0 && values.size * 2 <= count) dicts.set(col, new Map([...values].map((v, i) => [v, i])))
  })
  const rows = records.map((r) => {
    const rec = r as Record<string, unknown>
    const row = keys.map((key, col) => {
      const v = rec[key]
      if (v === undefined) return ABSENT
      const dict = dicts.get(col)
      if (dict) return dict.get(v as string) as number
      // Lug'atsiz ustunda -1 (absent belgisi) bilan adashmasin
      return v === ABSENT ? [ABSENT] : v
    })
    while (row.length > 0 && row[row.length - 1] === ABSENT) row.pop()
    return row
  })
  const d: Record<string, string[]> = {}
  for (const [col, dict] of dicts) d[String(col)] = [...dict.keys()]
  return { $tbl: 1, k: keys, d, r: rows }
}

export function decodeTable(value: CompactTable): unknown[] {
  return value.r.map((row) => {
    const rec: Record<string, unknown> = {}
    if (!Array.isArray(row)) return rec
    value.k.forEach((key, col) => {
      if (col >= row.length) return
      const raw = row[col]
      if (raw === ABSENT) return
      const dict = value.d[String(col)]
      if (dict) {
        const v = dict[raw as number]
        if (v !== undefined) rec[key] = v
      } else rec[key] = Array.isArray(raw) && raw.length === 1 && raw[0] === ABSENT ? ABSENT : raw
    })
    return rec
  })
}
