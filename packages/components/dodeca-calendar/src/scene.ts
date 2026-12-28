import {
  CanvasTexture,
  DirectionalLight,
  EdgesGeometry,
  Euler,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  MeshLambertMaterial,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { loadDodecaModel } from './dodeca-model'
import { drawMonthFace } from './face-texture'

import type { Material, Mesh } from 'three'
import type { DodecaModel } from './dodeca-model'
import type { DodecaTheme } from './face-texture'

/** 折好后的初始朝向：稍微俯视、偏左，能看到四月和它周围的几个面 */
const DEFAULT_ROTATION = new Euler(0.45, -0.5, 0)
/** 自动取景时四周留白 */
const FIT_MARGIN = 1.08
/** 推近到某个月后，五边形内切圆与容器短边的比例：略大于 1，让这一面铺满画面 */
const ZOOM_FILL = 1.04
/** 推近 / 拉远的时长占 duration 的比例 */
const ZOOM_SHARE = 0.7
/** 从十二面体推近时，展开到这个进度才开始推近；拉远反过来 */
const ZOOM_DELAY = 0.3
/** 拖过容器短边转半圈 */
const DRAG_TURN = Math.PI
/** 松手后惯性转动衰减的时间常数（ms） */
const INERTIA_MS = 260
/** 松手前停顿超过这个时间（ms）不加惯性 */
const INERTIA_IDLE_MS = 80

const AXIS_X = new Vector3(1, 0, 0)
const AXIS_Y = new Vector3(0, 1, 0)
const IDENTITY = new Quaternion()

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** 偏移材质的深度，让棱线画在面上而不闪烁 */
const faceMaterial = () =>
  new MeshLambertMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })

/** 一个随时间从 from 过渡到 to 的数值 */
interface Tween {
  value: number
  from: number
  to: number
  start: number
  duration: number
  active: boolean
}

const tween = (value: number): Tween => ({
  value,
  from: value,
  to: value,
  start: 0,
  duration: 0,
  active: false,
})

export interface DodecaMonths {
  year: number
  theme: DodecaTheme
  today?: Date
  selected?: Date
  /** 1 ~ 7，周一 ~ 周日 */
  firstDayOfWeek?: number
}

/** 十二面体日历的 three.js 场景。只在有 WebGL 的浏览器里创建 */
export class DodecaCalendarScene {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(30, 1, 0.01, 100)

  /** 折叠 / 展开、推近 / 拉远的动画结束时调用 */
  onFinish?: () => void

  private model?: DodecaModel
  /** 用户拖拽的旋转 */
  private readonly pivot = new Group()
  /** 把模型中心移到原点 */
  private readonly offset = new Group()
  private readonly fronts = Array.from({ length: 12 }, faceMaterial)
  private readonly paper = faceMaterial()
  private readonly edgeMaterial = new LineBasicMaterial()
  /** 指针悬停的那一面的棱线：线变深，与 Button 的 hover 一致 */
  private readonly hoverMaterial = new LineBasicMaterial()
  private readonly edges: EdgesGeometry[] = []
  private readonly lines: LineSegments[] = []
  private readonly textures: CanvasTexture[] = []
  /** 每个月正面的中心（网格局部坐标） */
  private readonly centroids: Vector3[] = []
  /** 五边形内切圆半径 */
  private faceInradius = 0
  private months?: DodecaMonths
  private hover = -1

  /** 0 为平面展开图，1 为十二面体 */
  private readonly fold = tween(1)
  /** 0 为看全貌，1 为推近到 focus 那个月 */
  private readonly zoom = tween(0)
  /** 推近的月份，0 ~ 11。拉远时保留，镜头要从这一面退出来 */
  private focus = 0
  private zoomed = false
  /** 拉远后回到折好还是展开 */
  private targetFolded = true
  private animating = false

  private readonly rotation = new Quaternion().setFromEuler(DEFAULT_ROTATION)
  /** 惯性角速度（rad/ms），x 绕竖直轴，y 绕水平轴 */
  private readonly velocity = new Vector2()
  private dragging = false
  private readonly raycaster = new Raycaster()
  private readonly ndc = new Vector2()
  private readonly q = new Quaternion()
  private readonly v = new Vector3()
  private readonly w = new Vector3()

  private width = 1
  private height = 1
  private raf = 0
  private lastFrame = 0
  private disposed = false

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setClearColor(0x000000, 0)

    // three.js r155+ 用物理光照单位：光强 π 时漫反射等于材质本色。
    // 线框风格靠棱线分面，明暗只做轻微提示：背光面约为本色的 75%，正对光的面接近本色
    const hemi = new HemisphereLight(0xffffff, 0xe9ebee, 2.4)
    const sun = new DirectionalLight(0xffffff, 1)
    sun.position.set(0.4, 0.6, 1)
    this.scene.add(hemi, sun, this.pivot)
    this.pivot.add(this.offset)
  }

  /** 解析内置模型；在其他方法之前或之后调用都可以 */
  async load() {
    const model = await loadDodecaModel()
    if (this.disposed) {
      model.dispose()
      return
    }
    this.model = model

    const replaced = new Set<Material>()
    const swap = (mesh: Mesh, material: Material) => {
      ;(Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(
        (m) => replaced.add(m)
      )
      mesh.material = material
    }
    model.fronts.forEach((mesh, i) => {
      swap(mesh, this.fronts[i])
      const edges = new EdgesGeometry(mesh.geometry)
      const line = new LineSegments(edges, this.edgeMaterial)
      this.edges.push(edges)
      this.lines.push(line)
      mesh.add(line)

      const position = mesh.geometry.getAttribute('position')
      const center = new Vector3()
      for (let k = 0; k < position.count; k++) {
        center.add(this.v.fromBufferAttribute(position, k))
      }
      this.centroids.push(center.divideScalar(position.count))
    })
    model.papers.forEach((mesh) => swap(mesh, this.paper))
    replaced.forEach((m) => m.dispose())

    // 外接圆半径 × cos36°
    const corner = this.v.fromBufferAttribute(
      model.fronts[0].geometry.getAttribute('position'),
      0
    )
    this.faceInradius =
      corner.distanceTo(this.centroids[0]) * Math.cos(Math.PI / 5)

    this.offset.add(model.root)
    this.drawMonths()
    this.setHover(this.hover)
    this.applyState()
  }

  setMonths(months: DodecaMonths) {
    this.months = months
    this.drawMonths()
  }

  /** 折叠或展开；推近时只记下来，拉远后再回到这个状态。duration 为 0 时直接跳到终态 */
  setFolded(folded: boolean, duration: number) {
    this.targetFolded = folded
    if (this.zoomed) return
    const to = folded ? 1 : 0
    if (to === this.fold.to) return
    this.velocity.set(0, 0)
    this.run(this.fold, to, duration * Math.abs(to - this.fold.value), 0)
    this.kick()
  }

  /**
   * 推近到某个月（0 ~ 11），十二面体会先展开；null 为拉远并回到折叠 / 展开状态。
   * 已经推近时换月份，镜头直接跳过去，不播放动画
   */
  setFocus(month: number | null, duration: number) {
    if (month === null) {
      if (!this.zoomed) return
      this.zoomed = false
      const to = this.targetFolded ? 1 : 0
      const zoomTime = duration * ZOOM_SHARE * this.zoom.value
      this.run(this.zoom, 0, zoomTime, 0)
      this.run(this.fold, to, duration * Math.abs(to - this.fold.value), 0)
    } else if (this.zoomed) {
      this.focus = month
      this.applyState()
      return
    } else {
      this.focus = month
      this.zoomed = true
      this.velocity.set(0, 0)
      this.setHover(-1)
      const unfold = this.fold.value
      this.run(this.fold, 0, duration * unfold, 0)
      this.run(
        this.zoom,
        1,
        duration * ZOOM_SHARE * (1 - this.zoom.value),
        duration * unfold * ZOOM_DELAY
      )
    }
    this.kick()
  }

  /** 完全折好、没有推近、没有在动画中，才可以拖拽 */
  get rotatable() {
    return !this.animating && !this.zoomed && this.fold.value === 1
  }

  /** 推近动画已经结束，镜头停在 focus 那一面 */
  get focused() {
    return this.zoomed && !this.animating
  }

  /**
   * 画布上某一点下面是哪个月的正面
   * @param x 归一化设备坐标，-1（左）~ 1（右）
   * @param y 归一化设备坐标，-1（下）~ 1（上）
   * @returns 0 ~ 11，没有点中为 -1
   */
  pickMonth(x: number, y: number) {
    if (!this.model) return -1
    this.scene.updateMatrixWorld()
    this.camera.updateMatrixWorld()
    this.raycaster.setFromCamera(this.ndc.set(x, y), this.camera)
    const hit = this.raycaster.intersectObjects(this.model.fronts, false)[0]
    return hit ? this.model.fronts.indexOf(hit.object as Mesh) : -1
  }

  /** 加深某个月的棱线，-1 为取消 */
  setHover(month: number) {
    this.hover = month
    this.lines.forEach((line, i) => {
      line.material = i === month ? this.hoverMaterial : this.edgeMaterial
    })
    this.requestRender()
  }

  dragStart() {
    this.dragging = true
    this.velocity.set(0, 0)
  }

  /** dx / dy 为指针移动的像素，dt 为距上次移动的毫秒数 */
  drag(dx: number, dy: number, dt: number) {
    if (!this.rotatable) return
    const k = DRAG_TURN / Math.min(this.width, this.height)
    const ax = dx * k
    const ay = dy * k
    this.spin(ax, ay)
    if (dt > 0) this.velocity.set(ax / dt, ay / dt)
    this.requestRender()
  }

  /** idle 为最后一次移动到松手的毫秒数 */
  dragEnd(idle: number) {
    this.dragging = false
    if (idle > INERTIA_IDLE_MS || !this.rotatable) this.velocity.set(0, 0)
    this.requestRender()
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
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.model?.dispose()
    this.edges.forEach((g) => g.dispose())
    this.textures.forEach((t) => t.dispose())
    this.fronts.forEach((m) => m.dispose())
    this.paper.dispose()
    this.edgeMaterial.dispose()
    this.hoverMaterial.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  /** 高分屏用 1024 的贴图，否则 512 */
  private get textureSize() {
    return this.renderer.getPixelRatio() > 1 ? 1024 : 512
  }

  private drawMonths() {
    if (!this.model || !this.months) return
    const { theme, ...face } = this.months
    this.paper.color.set(theme.paper)
    this.edgeMaterial.color.set(theme.edge)
    this.hoverMaterial.color.set(theme.rule)
    this.fronts.forEach((material, month) => {
      let texture = this.textures[month]
      if (!texture) {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = this.textureSize
        texture = new CanvasTexture(canvas)
        texture.colorSpace = SRGBColorSpace
        // glTF 的 UV 原点在左上角
        texture.flipY = false
        texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
        this.textures[month] = texture
        material.map = texture
        material.needsUpdate = true
      }
      const canvas = texture.image as HTMLCanvasElement
      const ctx = canvas.getContext('2d')
      if (ctx) {
        drawMonthFace(ctx, canvas.width, { ...face, month, theme })
      }
      texture.needsUpdate = true
    })
    this.requestRender()
  }

  private run(t: Tween, to: number, duration: number, delay: number) {
    if (duration <= 0) {
      t.value = t.from = t.to = to
      t.active = false
      return
    }
    t.from = t.value
    t.to = to
    t.start = performance.now() + delay
    t.duration = duration
    t.active = true
  }

  /** 有动画就开始播放，否则直接到终态并通知结束 */
  private kick() {
    if (this.fold.active || this.zoom.active) {
      this.animating = true
      this.requestRender()
    } else {
      this.animating = false
      this.applyState()
      this.onFinish?.()
    }
  }

  /** 推进一帧，返回是否还在动 */
  private step(t: Tween, now: number) {
    if (!t.active) return false
    const k = (now - t.start) / t.duration
    if (k >= 1) {
      t.value = t.to
      t.active = false
      return false
    }
    if (k > 0) t.value = lerp(t.from, t.to, easeInOutCubic(k))
    return true
  }

  /** 绕竖直轴转 ax、绕水平轴转 ay（弧度），都是相机坐标系里的轴 */
  private spin(ax: number, ay: number) {
    this.rotation
      .premultiply(this.q.setFromAxisAngle(AXIS_X, ay))
      .premultiply(this.q.setFromAxisAngle(AXIS_Y, ax))
      .normalize()
    this.pivot.quaternion.copy(this.rotation)
  }

  /** 按折叠进度更新各面、居中和朝向（展开时转回正对相机），再更新镜头 */
  private applyState() {
    const p = this.fold.value
    this.pivot.quaternion.slerpQuaternions(IDENTITY, this.rotation, p)
    const model = this.model
    if (model) {
      model.fold(p)
      const flat = model.flatBox.getCenter(this.v)
      const folded = model.foldedBox.getCenter(this.w)
      this.offset.position.lerpVectors(flat, folded, p).negate()
      // model.fold 只更新了模型内部，pivot 和 offset 变了要从上往下重算
      this.pivot.updateMatrixWorld(true)
    }
    this.updateCamera()
  }

  /** 镜头始终沿 -z 看：在全貌和推近之间按 zoom 插值，推近时跟着那一面走 */
  private updateCamera() {
    const cam = this.camera
    cam.aspect = this.width / this.height
    const model = this.model
    if (model) {
      const tan = Math.tan((cam.fov * Math.PI) / 360)
      /** 视野较窄方向的半角正切 */
      const tanMin = Math.min(tan, tan * cam.aspect)
      const size = model.flatBox.getSize(this.v)
      const flat =
        Math.max(size.y / 2 / tan, size.x / 2 / (tan * cam.aspect)) *
          FIT_MARGIN +
        size.z / 2
      // 十二面体会被任意旋转，按外接球取景
      const folded = (model.radius / Math.sin(Math.atan(tanMin))) * FIT_MARGIN
      let x = 0
      let y = 0
      let z = lerp(flat, folded, this.fold.value)
      let lookZ = 0
      const k = this.zoom.value
      if (k > 0) {
        const c = this.w
          .copy(this.centroids[this.focus])
          .applyMatrix4(model.fronts[this.focus].matrixWorld)
        const close = this.faceInradius / (tanMin * ZOOM_FILL)
        x = lerp(0, c.x, k)
        y = lerp(0, c.y, k)
        lookZ = lerp(0, c.z, k)
        z = lerp(z, c.z + close, k)
      }
      const distance = z - lookZ
      cam.position.set(x, y, z)
      cam.lookAt(x, y, lookZ)
      cam.near = distance / 100
      cam.far = distance + Math.max(size.x, size.y) + model.radius * 2
    }
    cam.updateProjectionMatrix()
    this.requestRender()
  }

  private requestRender() {
    if (!this.raf && !this.disposed) {
      this.raf = requestAnimationFrame(this.frame)
    }
  }

  private frame = (now: number) => {
    this.raf = 0
    const dt = this.lastFrame ? Math.min(now - this.lastFrame, 64) : 16
    let active = false
    let finished = false

    if (this.animating) {
      const folding = this.step(this.fold, now)
      const zooming = this.step(this.zoom, now)
      if (folding || zooming) {
        active = true
      } else {
        this.animating = false
        finished = true
      }
      this.applyState()
    }

    if (!this.dragging && this.velocity.lengthSq() > 0) {
      this.spin(this.velocity.x * dt, this.velocity.y * dt)
      this.velocity.multiplyScalar(Math.exp(-dt / INERTIA_MS))
      if (this.velocity.length() < 1e-5) this.velocity.set(0, 0)
      else active = true
    }

    this.renderer.render(this.scene, this.camera)
    if (active) {
      this.lastFrame = now
      this.requestRender()
    } else {
      this.lastFrame = 0
    }
    if (finished) this.onFinish?.()
  }
}
