import { BufferGeometry, Float32BufferAttribute } from 'three'

/** 正三棱柱的尺寸（世界单位）。棱柱轴沿 +y，面 0 朝 +z */
export interface PrismGeometryOptions {
  /** 三角形边长 */
  side: number
  /** 棱柱高度（沿 y） */
  height: number
  /** 竖棱圆角半径 */
  cornerRadius: number
  /** 上下底面边缘的倒角半径，须小于 cornerRadius */
  bevel: number
  /** 每段竖棱圆角的分段数（偶数） */
  cornerSegments?: number
  /** 每圈倒角的分段数 */
  bevelSegments?: number
}

/**
 * 材质索引：0 / 1 / 2 为三个侧面，3 为竖棱圆角与上下底面。
 * 面 k 的法线方向为绕 y 轴 k × 120°，即 (sin, 0, cos)。
 */
export const PRISM_EDGE_MATERIAL = 3

const TAU = Math.PI * 2
const FACE_STEP = TAU / 3

/** 三角形外接圆半径 */
export const circumradius = (side: number) => side / Math.sqrt(3)

/** 一个侧面平直部分的宽度 */
export const flatFaceWidth = (side: number, cornerRadius: number) =>
  side - 2 * Math.sqrt(3) * cornerRadius

export function createPrismGeometry(opts: PrismGeometryOptions) {
  const {
    side,
    height,
    cornerRadius: rc,
    bevel,
    cornerSegments = 8,
    bevelSegments = 3,
  } = opts
  if (rc <= 0 || bevel < 0 || bevel >= rc || 2 * bevel >= height) {
    throw new RangeError('PrismGeometry: need 0 <= bevel < cornerRadius')
  }

  // 圆角圆心到中心的距离：外接圆半径 - 2 × 圆角半径
  const centerDist = circumradius(side) - 2 * rc

  // 截面轮廓：三段 120° 圆弧，按角度递增排列（从外侧看是从左到右）
  // 每个点记录方向角，圆弧端点的方向正好是相邻侧面的法线
  const profile: { cx: number; cz: number; phi: number }[] = []
  for (let j = 0; j < 3; j++) {
    const corner = j * FACE_STEP + FACE_STEP / 2 // 面 j 与面 j+1 之间的竖棱
    const cx = centerDist * Math.sin(corner)
    const cz = centerDist * Math.cos(corner)
    for (let i = 0; i <= cornerSegments; i++) {
      const phi = corner - FACE_STEP / 2 + (FACE_STEP * i) / cornerSegments
      profile.push({ cx, cz, phi })
    }
  }
  const P = profile.length

  // 纵向分层：底部倒角 θ ∈ [-90°, 0]，顶部倒角 θ ∈ [0, 90°]
  // 第 θ 层的轮廓向内收 bevel × (1 - cosθ)，法线为 (n·cosθ, sinθ)
  const layers: { y: number; inset: number; theta: number }[] = []
  const half = height / 2 - bevel
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= bevelSegments; i++) {
      const t = sign < 0 ? i / bevelSegments - 1 : i / bevelSegments
      const theta = (t * Math.PI) / 2
      layers.push({
        y: sign * half + bevel * Math.sin(theta),
        inset: bevel * (1 - Math.cos(theta)),
        theta,
      })
    }
  }

  const positions: number[] = []
  const normals: number[] = []
  for (const { y, inset, theta } of layers) {
    const r = rc - inset
    const c = Math.cos(theta)
    const s = Math.sin(theta)
    for (const { cx, cz, phi } of profile) {
      const nx = Math.sin(phi)
      const nz = Math.cos(phi)
      positions.push(cx + r * nx, y, cz + r * nz)
      normals.push(nx * c, s, nz * c)
    }
  }

  const buckets: number[][] = [[], [], [], []]
  const vid = (layer: number, k: number) => layer * P + (k % P)

  // 侧面：轮廓上相邻两点之间的四边形
  // 跨圆弧的段属于某个侧面（端点法线相同，平直）；圆弧内部的段属于竖棱
  for (let l = 0; l < layers.length - 1; l++) {
    for (let k = 0; k < P; k++) {
      const arcEnd = k % (cornerSegments + 1) === cornerSegments
      const mat = arcEnd
        ? (Math.floor(k / (cornerSegments + 1)) + 1) % 3
        : PRISM_EDGE_MATERIAL
      const a = vid(l, k)
      const b = vid(l, k + 1)
      const c = vid(l + 1, k + 1)
      const d = vid(l + 1, k)
      buckets[mat].push(a, b, c, a, c, d)
    }
  }

  // 上下底面：扇形三角化（轮廓是凸的）
  const capY = height / 2
  const bottomRing = 0
  const topRing = layers.length - 1
  const topCenter = positions.length / 3
  positions.push(0, capY, 0)
  normals.push(0, 1, 0)
  const bottomCenter = topCenter + 1
  positions.push(0, -capY, 0)
  normals.push(0, -1, 0)
  for (let k = 0; k < P; k++) {
    buckets[PRISM_EDGE_MATERIAL].push(
      topCenter,
      vid(topRing, k),
      vid(topRing, k + 1),
      bottomCenter,
      vid(bottomRing, k + 1),
      vid(bottomRing, k)
    )
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  const index: number[] = []
  buckets.forEach((tris, mat) => {
    geometry.addGroup(index.length, tris.length, mat)
    index.push(...tris)
  })
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return geometry
}
