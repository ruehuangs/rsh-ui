import { describe, expect, it } from 'vitest'
import { resolvePattern } from '../src/pattern'

describe('resolvePattern', () => {
  it('fills face 0 when no pattern is given', () => {
    expect(resolvePattern(undefined, 2, 3)).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ])
  })

  it('reads strings: 1 and 2 are faces, other chars are face 0', () => {
    expect(resolvePattern(['.12', 'x2 '], 2, 3)).toEqual([
      [0, 1, 2],
      [0, 2, 0],
    ])
  })

  it('centers a smaller pattern', () => {
    expect(resolvePattern(['1'], 3, 3)).toEqual([
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ])
  })

  it('crops a larger pattern around its center', () => {
    expect(resolvePattern(['000', '012', '000'], 1, 1)).toEqual([[1]])
  })

  it('reads number matrices and treats invalid values as face 0', () => {
    expect(
      resolvePattern(
        [
          [2, 1, 7],
          [-1, Number.NaN, 2],
        ],
        2,
        3
      )
    ).toEqual([
      [2, 1, 0],
      [0, 0, 2],
    ])
  })

  it('calls a function per cell', () => {
    expect(resolvePattern((r, c) => (r + c) % 3, 2, 3)).toEqual([
      [0, 1, 2],
      [1, 2, 0],
    ])
  })
})
