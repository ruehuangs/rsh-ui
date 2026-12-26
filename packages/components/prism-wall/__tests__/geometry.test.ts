import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { PRISM_EDGE_MATERIAL, createPrismGeometry } from '../src/geometry'
import { PRISM_LAYOUT } from '../src/scene'

const geometry = createPrismGeometry(PRISM_LAYOUT)
const pos = geometry.getAttribute('position')
const nor = geometry.getAttribute('normal')
const index = geometry.getIndex()!
const v = (i: number) => new Vector3().fromBufferAttribute(pos, i)
const n = (i: number) => new Vector3().fromBufferAttribute(nor, i)

describe('createPrismGeometry', () => {
  it('splits indices into 3 side faces + edge, covering every triangle', () => {
    expect(geometry.groups.map((g) => g.materialIndex)).toEqual([0, 1, 2, 3])
    const total = geometry.groups.reduce((sum, g) => sum + g.count, 0)
    expect(total).toBe(index.count)
  })

  it('winds every triangle outward (matches vertex normals)', () => {
    for (let t = 0; t < index.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => index.getX(t + k))
      const face = new Vector3()
        .subVectors(v(b), v(a))
        .cross(new Vector3().subVectors(v(c), v(a)))
      if (face.length() < 1e-9) continue // 退化三角形
      const avg = n(a).add(n(b)).add(n(c))
      expect(face.dot(avg)).toBeGreaterThan(0)
    }
  })

  it('points side face k at k × 120° around y (face 0 faces +z)', () => {
    for (const g of geometry.groups) {
      if (g.materialIndex === PRISM_EDGE_MATERIAL) continue
      const angle = (g.materialIndex! * 2 * Math.PI) / 3
      const dir = new Vector3(Math.sin(angle), 0, Math.cos(angle))
      for (let k = g.start; k < g.start + g.count; k++) {
        const normal = n(index.getX(k))
        const horizontal = new Vector3(normal.x, 0, normal.z).normalize()
        expect(horizontal.dot(dir)).toBeCloseTo(1, 6)
      }
    }
  })

  it('stays inside the requested size', () => {
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    expect(max.y - min.y).toBeCloseTo(PRISM_LAYOUT.height, 6)
    const reach = PRISM_LAYOUT.side / Math.sqrt(3) - PRISM_LAYOUT.cornerRadius
    for (let i = 0; i < pos.count; i++) {
      // position 是 Float32
      expect(Math.hypot(v(i).x, v(i).z)).toBeLessThanOrEqual(reach + 1e-6)
    }
    // 旋转时相邻棱柱不能相撞
    expect(PRISM_LAYOUT.pitchX).toBeGreaterThan(2 * reach)
  })

  it('rejects a bevel that does not fit', () => {
    expect(() =>
      createPrismGeometry({ ...PRISM_LAYOUT, bevel: PRISM_LAYOUT.cornerRadius })
    ).toThrow(RangeError)
  })
})
