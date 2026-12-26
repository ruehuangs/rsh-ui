import { prismFont3x5 } from './font'

import type { PrismFont } from './font'
import type { PrismFace } from './prism-wall'

/** 字与字之间空 1 列，行与行之间空 1 行 */
const LETTER_SPACING = 1
const LINE_SPACING = 1
/** 自动撑开时四周留的底色格数 */
const AUTO_PADDING = 1

export type PrismTextAlign = 'left' | 'center' | 'right'

/** 找到字符对应的字形：先找原字符，再找大写；都没有返回 undefined */
function glyphKey(font: PrismFont, ch: string) {
  if (font.glyphs[ch]) return ch
  const upper = ch.toUpperCase()
  return font.glyphs[upper] ? upper : undefined
}

/** 只保留字体里有的字符（小写字母在只有大写字形时转成大写），其余字符去掉 */
export function sanitizePrismText(
  text: string,
  font: PrismFont = prismFont3x5
) {
  let out = ''
  for (const ch of text) {
    const key = glyphKey(font, ch)
    if (key !== undefined) out += key
  }
  return out
}

const glyphWidth = (font: PrismFont, key: string) =>
  font.glyphs[key].reduce((max, row) => Math.max(max, row.length), 0)

const maxGlyphWidth = (font: PrismFont) =>
  Object.keys(font.glyphs).reduce(
    (max, key) => Math.max(max, glyphWidth(font, key)),
    0
  )

const lineCount = (rows: number, font: PrismFont) =>
  Math.max(0, Math.floor((rows + LINE_SPACING) / (font.height + LINE_SPACING)))

/**
 * 给定墙面尺寸最多能显示多少个字符。按最宽的字形算，任何字符组合都放得下，
 * 可直接用作输入框的 maxlength。
 * rows 或 columns 不传时尺寸随文字撑开，没有上限，返回 Infinity。
 */
export function getPrismTextCapacity(
  rows: number | undefined,
  columns: number | undefined,
  font: PrismFont = prismFont3x5
) {
  if (rows === undefined || columns === undefined) return Infinity
  const perLine = Math.max(
    0,
    Math.floor(
      (Math.floor(columns) + LETTER_SPACING) /
        (maxGlyphWidth(font) + LETTER_SPACING)
    )
  )
  return perLine * lineCount(Math.floor(rows), font)
}

export interface PrismTextLayoutOptions {
  /** 不传时按行数撑开 */
  rows?: number
  /** 不传时单行显示，按文字宽度撑开 */
  columns?: number
  font?: PrismFont
  align?: PrismTextAlign
  textFace?: PrismFace
  backgroundFace?: PrismFace
}

export interface PrismTextLayout {
  rows: number
  columns: number
  /** 实际显示的每一行（已过滤、已截断） */
  lines: string[]
  /** 实际显示的文字（已过滤、已截断），换行处不额外插入空格，可用作 aria-label */
  text: string
  faces: PrismFace[][]
}

/**
 * 把文字排成面索引矩阵。
 * - 先去掉字体里没有的字符；
 * - 设定了 columns 时按实际字宽换行，设定了 rows 时超出的行截掉；
 * - 整块文字垂直居中，每行按 align 水平对齐。
 */
export function layoutPrismText(
  text: string,
  {
    rows,
    columns,
    font = prismFont3x5,
    align = 'center',
    textFace = 1,
    backgroundFace = 0,
  }: PrismTextLayoutOptions = {}
): PrismTextLayout {
  const maxW = columns ?? Infinity
  const lineLimit = rows === undefined ? Infinity : lineCount(rows, font)

  const lineWidth = (line: string) =>
    Array.from(line).reduce(
      (sum, key, i) => sum + glyphWidth(font, key) + (i ? LETTER_SPACING : 0),
      0
    )

  // 贪心换行；遇到比整行还宽的字形就停下
  const clean = sanitizePrismText(text, font)
  const wrapped: string[] = []
  /** 每行在 clean 里的结束位置，用来还原实际显示的原文 */
  const ends: number[] = []
  let cur = ''
  let pos = 0
  for (const key of clean) {
    if (glyphWidth(font, key) > maxW) break
    if (!cur || lineWidth(cur + key) <= maxW) {
      cur += key
    } else {
      wrapped.push(cur)
      ends.push(pos)
      // 换行后不以空格开头
      cur = key === ' ' ? '' : key
    }
    pos += key.length
  }
  if (cur) {
    wrapped.push(cur)
    ends.push(pos)
  }
  const kept = Math.min(wrapped.length, lineLimit)
  // 去掉行尾空格（target 是 ES2018，没有 trimEnd）
  const shown = kept ? clean.slice(0, ends[kept - 1]).replace(/ +$/, '') : ''
  const lines = wrapped.slice(0, kept).map((line) => line.replace(/ +$/, ''))
  const widths = lines.map(lineWidth)

  const lineH = font.height + LINE_SPACING
  const contentW = Math.max(1, ...widths)
  const contentH = Math.max(1, lines.length) * lineH - LINE_SPACING
  const padX = columns === undefined ? AUTO_PADDING : 0
  const outRows = Math.max(1, rows ?? contentH + AUTO_PADDING * 2)
  const outCols = Math.max(1, columns ?? contentW + padX * 2)
  const faces: PrismFace[][] = Array.from({ length: outRows }, () =>
    Array.from({ length: outCols }, () => backgroundFace)
  )

  const top = Math.floor((outRows - (lines.length * lineH - LINE_SPACING)) / 2)
  lines.forEach((line, li) => {
    const free = outCols - 2 * padX - widths[li]
    let x =
      padX +
      (align === 'left' ? 0 : align === 'right' ? free : Math.floor(free / 2))
    const y0 = top + li * lineH
    for (const key of line) {
      const glyph = font.glyphs[key]
      const w = glyphWidth(font, key)
      for (let gy = 0; gy < font.height; gy++) {
        const row = faces[y0 + gy]
        if (!row) continue
        for (let gx = 0; gx < w; gx++) {
          if (glyph[gy]?.[gx] === '#' && x + gx >= 0 && x + gx < outCols) {
            row[x + gx] = textFace
          }
        }
      }
      x += w + LETTER_SPACING
    }
  })

  return { rows: outRows, columns: outCols, lines, text: shown, faces }
}
