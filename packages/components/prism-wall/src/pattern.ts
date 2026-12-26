import type { PrismFace, PrismWallPattern } from './prism-wall'

const toFace = (v: unknown): PrismFace => {
  const n = Number(v)
  return n === 1 || n === 2 ? n : 0
}

/**
 * 把图案统一成 rows × columns 的面索引矩阵（第 0 行在最上方）。
 * - 函数：按 (row, col) 逐格取值。
 * - 矩阵 / 字符串数组：比墙小时居中摆放，比墙大时裁掉四周。
 *   字符串里 '1' 是面 1，'2' 是面 2，其余字符都是面 0。
 * - 不合法的值一律当作面 0。
 */
export function resolvePattern(
  pattern: PrismWallPattern | undefined,
  rows: number,
  columns: number
): PrismFace[][] {
  if (typeof pattern === 'function') {
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: columns }, (_, c) => toFace(pattern(r, c)))
    )
  }

  // 字符串拆成字符，数字行原样复制
  const src = (pattern ?? []).map((line) => Array.from<string | number>(line))
  const srcRows = src.length
  const srcCols = src.reduce((max, line) => Math.max(max, line.length), 0)
  const offR = Math.floor((rows - srcRows) / 2)
  const offC = Math.floor((columns - srcCols) / 2)

  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: columns }, (_, c) => toFace(src[r - offR]?.[c - offC]))
  )
}
