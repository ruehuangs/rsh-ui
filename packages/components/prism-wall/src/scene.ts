import {
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import {
  PRISM_EDGE_MATERIAL,
  circumradius,
  createPrismGeometry,
} from './geometry'

import type { PrismFace, PrismWallVector } from './prism-wall'

/** 布局（世界单位，三角形边长为 1） */
export const PRISM_LAYOUT = {
  side: 1,
  height: 0.7,
  cornerRadius: 0.117,
  bevel: 0.04,
  /** 相邻棱柱轴线的水平间距，须大于 2 × (外接圆半径 - 圆角半径)，否则旋转时会相撞 */
  pitchX: 0.95,
  /** 相邻棱柱轴线的竖直间距 */
  pitchY: 0.817,
} as const

const STEP = (Math.PI * 2) / 3
const TAU = Math.PI * 2
/** 转两个面比转一个面多用的时间 */
const DOUBLE_STEP_FACTOR = 1.6
/** 回弹幅度 */
const OVERSHOOT = 1.1
/** 自动取景时四周留白 */
const FIT_MARGIN = 1.08

const R = circumradius(PRISM_LAYOUT.side)
/** 正面看棱柱的轮廓宽度（含两侧圆角） */
const PRISM_WIDTH =
  2 * ((R - 2 * PRISM_LAYOUT.cornerRadius) * Math.sin(Math.PI / 3)) +
  2 * PRISM_LAYOUT.cornerRadius
/** 旋转时最靠前的点到轴线的距离 */
const PRISM_REACH = R - PRISM_LAYOUT.cornerRadius

const easeOutBack = (t: number) => {
  const u = t - 1
  return 1 + (OVERSHOOT + 1) * u * u * u + OVERSHOOT * u * u
}

/** 墙面在世界坐标里的宽高 */
export function wallSize(rows: number, columns: number) {
  return {
    width: (columns - 1) * PRISM_LAYOUT.pitchX + PRISM_WIDTH,
    height: (rows - 1) * PRISM_LAYOUT.pitchY + PRISM_LAYOUT.height,
  }
}

export interface FlipOptions {
  /** 单个棱柱转一个面的时长（ms） */
  duration: number
  /** 相邻棱柱开始翻转的间隔（ms） */
  stagger: number
}

/** 三棱柱墙的 three.js 场景。只在有 WebGL 的浏览器里创建 */
export class PrismWallScene {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(35, 1, 0.1, 1000)

  /** 所有棱柱都转到位时调用 */
  onFinish?: () => void

  private readonly geometry = createPrismGeometry(PRISM_LAYOUT)
  private readonly materials = Array.from(
    { length: 4 },
    () => new MeshStandardMaterial({ roughness: 0.6, metalness: 0 })
  )
  private mesh?: InstancedMesh
  private rows = 0
  private columns = 0

  // 每个棱柱的状态，按 row * columns + col 索引
  private face = new Uint8Array(0)
  private shown = new Float64Array(0)
  private from = new Float64Array(0)
  private to = new Float64Array(0)
  private start = new Float64Array(0)
  private dur = new Float64Array(0)

  private cameraPosition?: PrismWallVector
  private readonly target = new Vector3()
  private width = 1
  private height = 1
  private raf = 0
  private animating = false
  private readonly m = new Matrix4()

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setClearColor(0x000000, 0)

    // three.js r155+ 用物理光照单位：强度约 π 时漫反射等于材质本色
    const hemi = new HemisphereLight(0xffffff, 0x666666, 1.2)
    const sun = new DirectionalLight(0xffffff, 2.5)
    sun.position.set(0.35, 0.55, 1)
    this.scene.add(hemi, sun)
  }

  setGrid(rows: number, columns: number) {
    if (rows === this.rows && columns === this.columns) return
    this.rows = rows
    this.columns = columns
    const count = rows * columns

    if (this.mesh) {
      this.scene.remove(this.mesh)
      this.mesh.dispose()
    }
    this.mesh = new InstancedMesh(this.geometry, this.materials, count)
    this.scene.add(this.mesh)

    this.face = new Uint8Array(count)
    this.shown = new Float64Array(count)
    this.from = new Float64Array(count)
    this.to = new Float64Array(count)
    this.start = new Float64Array(count)
    this.dur = new Float64Array(count)
    for (let i = 0; i < count; i++) this.place(i, 0)
    this.mesh.instanceMatrix.needsUpdate = true

    this.updateCamera()
  }

  setColors(colors: readonly [string, string, string], edge: string) {
    colors.forEach((c, i) => this.materials[i].color.set(c))
    this.materials[PRISM_EDGE_MATERIAL].color.set(edge)
    this.requestRender()
  }

  /** 把每个棱柱转到目标面。始终朝同一方向转，转过的面数取最少 */
  setFaces(faces: PrismFace[][], { duration, stagger }: FlipOptions) {
    const now = performance.now()
    // 延迟从第一个要翻的棱柱算起：只有局部变化（如时钟的秒位）时不用干等
    let first = Infinity
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.columns; c++) {
        if ((faces[r]?.[c] ?? 0) !== this.face[r * this.columns + c]) {
          first = Math.min(first, r + c)
        }
      }
    }
    let changed = false
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.columns; c++) {
        const i = r * this.columns + c
        const target = faces[r]?.[c] ?? 0
        const steps = (target - this.face[i] + 3) % 3
        if (steps === 0) continue
        changed = true
        this.face[i] = target
        this.from[i] = this.shown[i]
        this.to[i] -= steps * STEP
        if (duration > 0) {
          this.start[i] = now + (r + c - first) * stagger
          this.dur[i] = duration * (steps === 1 ? 1 : DOUBLE_STEP_FACTOR)
        } else {
          this.settle(i)
        }
      }
    }
    if (this.mesh) this.mesh.instanceMatrix.needsUpdate = true
    if (changed) this.animating = true
    this.requestRender()
  }

  /** position 不传时正对墙面自动取景 */
  setCamera(
    position: PrismWallVector | undefined,
    target: PrismWallVector,
    fov: number
  ) {
    this.cameraPosition = position
    this.target.set(...target)
    this.camera.fov = fov
    this.updateCamera()
  }

  resize(width: number, height: number, pixelRatio: number) {
    if (width <= 0 || height <= 0) return
    this.width = width
    this.height = height
    this.renderer.setPixelRatio(Math.min(pixelRatio, 2))
    this.renderer.setSize(width, height, false)
    this.updateCamera()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.mesh?.dispose()
    this.geometry.dispose()
    this.materials.forEach((m) => m.dispose())
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  private updateCamera() {
    const cam = this.camera
    cam.aspect = this.width / this.height
    const { width, height } = wallSize(this.rows || 1, this.columns || 1)
    let distance: number
    if (this.cameraPosition) {
      cam.position.set(...this.cameraPosition)
      distance = cam.position.distanceTo(this.target)
    } else {
      const tan = Math.tan((cam.fov * Math.PI) / 360)
      distance =
        Math.max(height / 2 / tan, width / 2 / (tan * cam.aspect)) *
          FIT_MARGIN +
        PRISM_REACH
      cam.position.set(this.target.x, this.target.y, this.target.z + distance)
    }
    cam.near = 0.1
    cam.far = distance + Math.hypot(width, height) + 10
    cam.lookAt(this.target)
    cam.updateProjectionMatrix()
    this.requestRender()
  }

  private place(i: number, angle: number) {
    const r = Math.floor(i / this.columns)
    const c = i % this.columns
    this.shown[i] = angle
    this.m.makeRotationY(angle)
    this.m.setPosition(
      (c - (this.columns - 1) / 2) * PRISM_LAYOUT.pitchX,
      ((this.rows - 1) / 2 - r) * PRISM_LAYOUT.pitchY,
      0
    )
    this.mesh!.setMatrixAt(i, this.m)
  }

  /** 转到位：角度归到 (-2π, 0]，避免一直累加 */
  private settle(i: number) {
    const a = this.to[i] % TAU
    this.to[i] = a > 0 ? a - TAU : a
    this.dur[i] = 0
    this.place(i, this.to[i])
  }

  private requestRender() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  private frame = (now: number) => {
    this.raf = 0
    let active = false
    if (this.mesh && this.animating) {
      for (let i = 0; i < this.dur.length; i++) {
        if (this.dur[i] <= 0) continue
        const t = (now - this.start[i]) / this.dur[i]
        if (t >= 1) {
          this.settle(i)
        } else {
          active = true
          if (t > 0) {
            this.place(
              i,
              this.from[i] + (this.to[i] - this.from[i]) * easeOutBack(t)
            )
          }
        }
      }
      this.mesh.instanceMatrix.needsUpdate = true
    }
    this.renderer.render(this.scene, this.camera)
    if (active) {
      this.requestRender()
    } else if (this.animating) {
      this.animating = false
      this.onFinish?.()
    }
  }
}
