import { describe, expect, it } from 'vitest'
import { prismFont3x5 } from '../src/font'
import {
  getPrismTextCapacity,
  layoutPrismText,
  sanitizePrismText,
} from '../src/text'

import type { PrismFace } from '../src/prism-wall'

/** 把面矩阵画成字符串，方便比对：面 0 为 '.'，面 1 为 '#' */
const draw = (faces: PrismFace[][]) =>
  faces.map((row) => row.map((f) => '.#@'[f]).join(''))

describe('prismFont3x5', () => {
  it('has well-formed glyphs', () => {
    for (const [key, glyph] of Object.entries(prismFont3x5.glyphs)) {
      expect(glyph, key).toHaveLength(prismFont3x5.height)
      const width = glyph[0].length
      expect(width, key).toBeGreaterThan(0)
      for (const row of glyph) {
        expect(row, key).toMatch(/^[#.]+$/)
        expect(row.length, key).toBe(width)
      }
    }
  })
})

describe('sanitizePrismText', () => {
  it('upper-cases letters and drops unsupported chars', () => {
    expect(sanitizePrismText('Hi, 你好 2026!')).toBe('HI,  2026!')
  })
})

describe('getPrismTextCapacity', () => {
  it('counts by the widest glyph', () => {
    // 每行 ⌊(31 + 1) / 4⌋ = 8 字，共 ⌊(11 + 1) / 6⌋ = 2 行
    expect(getPrismTextCapacity(11, 31)).toBe(16)
    expect(getPrismTextCapacity(4, 31)).toBe(0) // 一行都放不下
    expect(getPrismTextCapacity(undefined, 31)).toBe(Infinity)
  })

  it('never overflows: capacity chars of the widest glyph all show', () => {
    const rows = 11
    const columns = 31
    const text = 'W'.repeat(getPrismTextCapacity(rows, columns))
    const { lines } = layoutPrismText(text, { rows, columns })
    expect(lines.join('')).toBe(text)
  })
})

describe('layoutPrismText', () => {
  it('auto-sizes to one line with 1 cell of padding', () => {
    const layout = layoutPrismText('12:34:56')
    // 6 位数字 × 3 + 2 个冒号 × 1 + 7 个字距 = 27，加左右各 1
    expect(layout.columns).toBe(29)
    expect(layout.rows).toBe(7)
    expect(draw(layout.faces)).toEqual([
      '.............................',
      '..#..###...###.#.#...###.###.',
      '.##....#.#...#.#.#.#.#...#...',
      '..#..###...###.###...###.###.',
      '..#..#...#...#...#.#...#.#.#.',
      '.###.###...###...#...###.###.',
      '.............................',
    ])
  })

  it('wraps by real glyph widths, then truncates extra lines', () => {
    // 15 列：'1:2:3' 宽 3+1+1+1+3+1+1+1+3 = 15，正好一行
    expect(layoutPrismText('1:2:3', { columns: 15, rows: 5 }).lines).toEqual([
      '1:2:3',
    ])
    const { lines } = layoutPrismText('AAAA BBBB CCCC', {
      columns: 15,
      rows: 11,
    })
    // 每行最多 4 个 3 列宽的字；换行后不以空格开头；只放得下 2 行
    expect(lines).toEqual(['AAAA', 'BBBB'])
  })

  it('keeps the shown text intact across line breaks', () => {
    // 'HELLO PR' 正好 31 列，'ISM' 换到下一行：原文里没有空格的地方不能多出空格
    const mid = layoutPrismText('HELLO PRISM', { columns: 31, rows: 11 })
    expect(mid.lines).toEqual(['HELLO PR', 'ISM'])
    expect(mid.text).toBe('HELLO PRISM')
    // 在空格处换行：空格保留在原文里，不出现在行首
    const atSpace = layoutPrismText('AAAA BBBB', { columns: 15, rows: 11 })
    expect(atSpace.lines).toEqual(['AAAA', 'BBBB'])
    expect(atSpace.text).toBe('AAAA BBBB')
    // 截断：只算显示出来的部分
    expect(
      layoutPrismText('AAAA BBBB CCCC', { columns: 15, rows: 11 }).text
    ).toBe('AAAA BBBB')
  })

  it('aligns each line and uses the given faces', () => {
    const left = layoutPrismText('1', {
      columns: 7,
      rows: 5,
      align: 'left',
      textFace: 2,
    })
    expect(draw(left.faces)[4]).toBe('@@@....')
    const right = layoutPrismText('1', {
      columns: 7,
      rows: 5,
      align: 'right',
      textFace: 0,
      backgroundFace: 1,
    })
    expect(draw(right.faces)[0]).toBe('#####.#')
  })

  it('stops at a glyph wider than the wall', () => {
    expect(layoutPrismText('A1', { columns: 2, rows: 5 }).lines).toEqual([])
  })
})
