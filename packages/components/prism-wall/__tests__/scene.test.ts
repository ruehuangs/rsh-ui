import { Matrix4 } from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PrismWallScene } from '../src/scene'

import type { InstancedMesh } from 'three'
import type { PrismFace } from '../src/prism-wall'

// happy-dom 没有 WebGL，换成空壳渲染器，只测翻转逻辑
vi.mock('three', async (importOriginal) => ({
  ...(await importOriginal<typeof import('three')>()),
  WebGLRenderer: class {
    setClearColor() {}
    setPixelRatio() {}
    setSize() {}
    render() {}
    dispose() {}
    forceContextLoss() {}
  },
}))

type Internals = {
  mesh: InstancedMesh
  shown: Float64Array
  frame: (now: number) => void
}

const STEP = (Math.PI * 2) / 3

/** 读出第 i 个棱柱朝前的面，并检查角度正好落在某个面上 */
function frontFace(wall: PrismWallScene, i: number): PrismFace {
  const m = new Matrix4()
  ;(wall as unknown as Internals).mesh.getMatrixAt(i, m)
  const angle = Math.atan2(m.elements[8], m.elements[0])
  const steps = -angle / STEP
  expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-5) // instanceMatrix 是 Float32
  return (((Math.round(steps) % 3) + 3) % 3) as PrismFace
}

/** 当前显示的角度（不归一化，能看出转动方向） */
const angleOf = (wall: PrismWallScene, i: number) =>
  (wall as unknown as Internals).shown[i]

const runFrame = (wall: PrismWallScene, now: number) =>
  (wall as unknown as Internals).frame(now)

describe('PrismWallScene', () => {
  let wall: PrismWallScene
  beforeEach(() => {
    vi.spyOn(performance, 'now').mockReturnValue(1000)
    wall = new PrismWallScene(document.createElement('canvas'))
    wall.setGrid(2, 3)
  })

  it('jumps straight to the pattern when duration is 0', () => {
    const faces: PrismFace[][] = [
      [0, 1, 2],
      [2, 1, 0],
    ]
    wall.setFaces(faces, { duration: 0, stagger: 0 })
    faces.flat().forEach((f, i) => expect(frontFace(wall, i)).toBe(f))
  })

  it('animates with a diagonal stagger, then settles and finishes', () => {
    const onFinish = vi.fn()
    wall.onFinish = onFinish
    wall.setFaces(
      [
        [1, 1, 1],
        [1, 1, 1],
      ],
      { duration: 100, stagger: 50 }
    )

    // 第 0 个（左上）已经转了一半，第 5 个（右下，延迟 150ms）还没开始
    runFrame(wall, 1050)
    expect(angleOf(wall, 0)).toBeLessThan(0)
    expect(angleOf(wall, 5)).toBe(0)
    expect(onFinish).not.toHaveBeenCalled()

    runFrame(wall, 1000 + 150 + 100)
    for (let i = 0; i < 6; i++) expect(frontFace(wall, i)).toBe(1)
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('always turns the same way, by the fewest faces', () => {
    const go = (f: PrismFace) => {
      wall.setFaces(
        [
          [f, f, f],
          [f, f, f],
        ],
        { duration: 100, stagger: 0 }
      )
    }
    go(2) // 0 → 2：转两个面
    runFrame(wall, 1050)
    const mid = angleOf(wall, 0)
    expect(mid).toBeLessThan(0) // 负方向
    expect(mid).toBeGreaterThan(-2 * STEP - 0.5)

    // 中途改成面 1：从当前角度接着转，不回头
    go(1)
    runFrame(wall, 1000 + 1000)
    expect(frontFace(wall, 0)).toBe(1)
  })

  it('starts the stagger at the first prism that changes', () => {
    // 只改右下角（第 5 个，r + c = 3）：不用等前面 3 × stagger
    wall.setFaces(
      [
        [0, 0, 0],
        [0, 0, 1],
      ],
      { duration: 100, stagger: 50 }
    )
    runFrame(wall, 1050)
    expect(angleOf(wall, 5)).toBeLessThan(0)
  })

  it('rebuilds instances when the grid changes', () => {
    wall.setGrid(3, 4)
    expect((wall as unknown as Internals).mesh.count).toBe(12)
  })
})
