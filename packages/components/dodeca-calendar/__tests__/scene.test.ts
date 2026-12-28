import { Quaternion } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DodecaCalendarScene } from '../src/scene'

import type { LineSegments, Material } from 'three'

// happy-dom 没有 WebGL，换成空壳渲染器，只测折叠、推近与点选逻辑
vi.mock('three', async (importOriginal) => ({
  ...(await importOriginal<typeof import('three')>()),
  WebGLRenderer: class {
    capabilities = { getMaxAnisotropy: () => 1 }
    setClearColor() {}
    setPixelRatio() {}
    getPixelRatio() {
      return 1
    }
    setSize() {}
    render() {}
    dispose() {}
    forceContextLoss() {}
  },
}))

type Internals = {
  pivot: { quaternion: Quaternion }
  fold: { value: number }
  zoom: { value: number }
  lines: LineSegments[]
  hoverMaterial: Material
}

const internals = (s: DodecaCalendarScene) => s as unknown as Internals

async function createScene() {
  const scene = new DodecaCalendarScene(document.createElement('canvas'))
  scene.resize(400, 400, 1)
  await scene.load()
  return scene
}

describe('DodecaCalendarScene', () => {
  let scene: DodecaCalendarScene

  beforeEach(async () => {
    scene = await createScene()
  })

  afterEach(() => {
    scene.dispose()
    vi.useRealTimers()
  })

  it('moves the camera back to fit the unfolded net', () => {
    const folded = scene.camera.position.z
    scene.setFolded(false, 0)
    expect(internals(scene).fold.value).toBe(0)
    expect(scene.camera.position.z).toBeGreaterThan(folded * 1.5)
  })

  it('rotates only when fully folded, and faces the camera when unfolded', () => {
    expect(scene.rotatable).toBe(true)
    const before = internals(scene).pivot.quaternion.clone()
    scene.dragStart()
    scene.drag(40, -20, 16)
    scene.dragEnd(0)
    expect(internals(scene).pivot.quaternion.angleTo(before)).toBeGreaterThan(
      0.1
    )

    scene.setFolded(false, 0)
    expect(scene.rotatable).toBe(false)
    expect(
      internals(scene).pivot.quaternion.angleTo(new Quaternion())
    ).toBeCloseTo(0)
    const flat = internals(scene).pivot.quaternion.clone()
    scene.drag(40, -20, 16)
    expect(internals(scene).pivot.quaternion.angleTo(flat)).toBe(0)
  })

  it('picks the face under the pointer', () => {
    // 折好时画面中心一定落在某一面上，四角是空白
    expect(scene.pickMonth(0, 0)).toBeGreaterThanOrEqual(0)
    expect(scene.pickMonth(0.98, 0.98)).toBe(-1)
  })

  it('zooms into every month so that its face fills the view', () => {
    for (let month = 0; month < 12; month++) {
      scene.setFocus(month, 0)
      expect(scene.focused).toBe(true)
      expect(scene.rotatable).toBe(false)
      expect(internals(scene).fold.value).toBe(0)
      // 五边形内切圆略大于画面，中心和四边的中点都在这一面上
      for (const [x, y] of [
        [0, 0],
        [0.95, 0],
        [-0.95, 0],
        [0, 0.95],
        [0, -0.95],
      ]) {
        expect(scene.pickMonth(x, y)).toBe(month)
      }
    }
  })

  it('zooms back out to the folded or unfolded overview', () => {
    const overview = scene.camera.position.clone()
    scene.setFocus(3, 0)
    // 推近期间改 folded 只记下来
    scene.setFolded(false, 0)
    expect(internals(scene).zoom.value).toBe(1)

    scene.setFocus(null, 0)
    expect(scene.focused).toBe(false)
    expect(internals(scene).fold.value).toBe(0)
    expect(internals(scene).zoom.value).toBe(0)

    scene.setFolded(true, 0)
    expect(scene.rotatable).toBe(true)
    expect(scene.camera.position.distanceTo(overview)).toBeCloseTo(0)
  })

  it('darkens the edges of the hovered face', () => {
    scene.setHover(2)
    const { lines, hoverMaterial } = internals(scene)
    expect(lines.filter((l) => l.material === hoverMaterial)).toEqual([
      lines[2],
    ])
    scene.setHover(-1)
    expect(lines.some((l) => l.material === hoverMaterial)).toBe(false)
  })

  describe('animations', () => {
    beforeEach(async () => {
      // 先装假定时器再建场景，否则 load 时排下的真 requestAnimationFrame 会挡住后续渲染
      vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] })
      scene.dispose()
      scene = await createScene()
    })

    it('calls onFinish when the fold animation ends', () => {
      const onFinish = vi.fn()
      scene.onFinish = onFinish
      scene.setFolded(false, 300)
      expect(scene.rotatable).toBe(false)
      vi.advanceTimersByTime(200)
      expect(onFinish).not.toHaveBeenCalled()
      vi.advanceTimersByTime(200)
      expect(onFinish).toHaveBeenCalledTimes(1)
      expect(internals(scene).fold.value).toBe(0)
    })

    it('unfolds first, then zooms in, and reports focused at the end', () => {
      const onFinish = vi.fn()
      scene.onFinish = onFinish
      scene.setFocus(5, 1000)
      vi.advanceTimersByTime(250)
      // 展开已经开始，推近还没开始
      expect(internals(scene).fold.value).toBeLessThan(1)
      expect(internals(scene).zoom.value).toBe(0)
      expect(scene.focused).toBe(false)
      vi.advanceTimersByTime(900)
      expect(onFinish).toHaveBeenCalledTimes(1)
      expect(scene.focused).toBe(true)
      expect(scene.pickMonth(0, 0)).toBe(5)
    })
  })
})
