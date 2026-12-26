/** 棱柱朝前的面：0 / 1 / 2 */
export type PrismFace = 0 | 1 | 2

/**
 * 图案，三种写法：
 * - 数字矩阵：`[[0, 1, 2], ...]`，第 0 行在最上方
 * - 字符串数组：`['..11..', ...]`，'1' 是面 1，'2' 是面 2，其余字符都是面 0
 * - 函数：`(row, col) => face`
 *
 * 矩阵和字符串数组比墙小时居中摆放，比墙大时裁掉四周。
 */
export type PrismWallPattern =
  | readonly (readonly number[])[]
  | readonly string[]
  | ((row: number, col: number) => number)

/** 三维坐标 [x, y, z] */
export type PrismWallVector = readonly [number, number, number]

export interface PrismWallProps {
  /** @description 横向棱柱数量（列数） */
  columns?: number
  /** @description 纵向棱柱数量（行数） */
  rows?: number
  /** @description 三个侧面的颜色，依次为面 0 / 1 / 2 */
  colors?: readonly [string, string, string]
  /** @description 竖棱圆角与上下底面的颜色 */
  edgeColor?: string
  /** @description 要展示的图案 */
  pattern?: PrismWallPattern
  /**
   * @description 相机位置。墙面中心为原点，x 向右、y 向上，墙面朝 +z。
   * 不传时相机正对墙面，并按容器尺寸自动取景
   */
  cameraPosition?: PrismWallVector
  /** @description 相机注视点 */
  cameraTarget?: PrismWallVector
  /** @description 相机垂直视角（度） */
  fov?: number
  /** @description 单个棱柱转过一个面的时长（ms），0 为不播放动画 */
  duration?: number
  /** @description 相邻棱柱开始翻转的间隔（ms），形成从左上到右下的波浪 */
  stagger?: number
}

export const prismWallEmits = {
  /** 所有棱柱都转到当前图案 */
  finish: () => true,
}
export type PrismWallEmits = typeof prismWallEmits
