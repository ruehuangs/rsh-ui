import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { loadDodecaModel } from '../src/dodeca-model'

import type { DodecaModel } from '../src/dodeca-model'

/** 每个月正面的角点（世界坐标） */
function frontCorners(model: DodecaModel) {
  return model.fronts.map((mesh) => {
    const position = mesh.geometry.getAttribute('position')
    return Array.from({ length: position.count }, (_, i) =>
      new Vector3()
        .fromBufferAttribute(position, i)
        .applyMatrix4(mesh.matrixWorld)
    )
  })
}

/** 按距离合并重合的点 */
function cluster(points: Vector3[], eps = 1e-4) {
  const groups: Vector3[][] = []
  for (const p of points) {
    const group = groups.find((g) => g[0].distanceTo(p) < eps)
    if (group) group.push(p)
    else groups.push([p])
  }
  return groups
}

describe('DodecaModel', async () => {
  const model = await loadDodecaModel()

  it('has one front face per month', () => {
    expect(model.fronts).toHaveLength(12)
    expect(new Set(model.fronts).size).toBe(12)
    for (const corners of frontCorners(model)) {
      expect(corners).toHaveLength(5)
    }
  })

  it('lays all faces flat facing +z when unfolded', () => {
    model.fold(0)
    for (const p of frontCorners(model).flat()) {
      expect(Math.abs(p.z)).toBeLessThan(1e-5)
    }
    // 两朵花的展开图比十二面体大得多
    const flat = model.flatBox.getSize(new Vector3())
    const folded = model.foldedBox.getSize(new Vector3())
    expect(flat.x).toBeGreaterThan(folded.x * 1.5)
    expect(flat.y).toBeGreaterThan(folded.y * 1.5)
  })

  it('folds into a closed regular dodecahedron', () => {
    model.fold(1)
    const groups = cluster(frontCorners(model).flat())
    expect(groups).toHaveLength(20)
    expect(groups.every((g) => g.length === 3)).toBe(true)

    const center = model.foldedBox.getCenter(new Vector3())
    // 棱长 1：外接球半径 √3(1+√5)/4，内切球半径 √(250+110√5)/20
    expect(model.radius).toBeCloseTo((Math.sqrt(3) * (1 + Math.sqrt(5))) / 4, 4)
    for (const corners of frontCorners(model)) {
      const faceCenter = corners
        .reduce((sum, p) => sum.add(p), new Vector3())
        .divideScalar(5)
      expect(faceCenter.distanceTo(center)).toBeCloseTo(
        Math.sqrt(250 + 110 * Math.sqrt(5)) / 20,
        4
      )
    }
  })
})
