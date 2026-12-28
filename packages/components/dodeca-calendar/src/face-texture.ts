import {
  DODECA_MONTH_NAMES,
  getMonthCells,
  getWeekdayNames,
  isSameDay,
} from './calendar'

/** 绘制月历用的颜色和字体，来自 CSS 变量 */
export interface DodecaTheme {
  /** 正面底色 */
  background: string
  /** 背面和侧边 */
  paper: string
  /** 棱线 */
  edge: string
  /** 月份名、今天、选中的日期 */
  primary: string
  /** 日期 */
  text: string
  /** 星期表头、周末、年份 */
  textSecondary: string
  /** 表头下方的线 */
  rule: string
  fontFamily: string
}

/** CSS 变量缺失时的取值，与 docs/design/line-art.md 一致 */
const FALLBACK_THEME: DodecaTheme = {
  background: '#ffffff',
  paper: '#f1f2f4',
  edge: '#7c828b',
  primary: '#2a56d6',
  text: '#474c55',
  textSecondary: '#5f6672',
  rule: '#1c1f24',
  fontFamily: 'sans-serif',
}

export function readDodecaTheme(el: Element): DodecaTheme {
  const style = getComputedStyle(el)
  const read = (name: string, fallback: string) =>
    style.getPropertyValue(`--rsh-${name}`).trim() || fallback
  return {
    background: read('bg-color', FALLBACK_THEME.background),
    paper: read('fill-color', FALLBACK_THEME.paper),
    edge: read('border-color', FALLBACK_THEME.edge),
    primary: read('color-primary', FALLBACK_THEME.primary),
    text: read('text-color-regular', FALLBACK_THEME.text),
    textSecondary: read('text-color-secondary', FALLBACK_THEME.textSecondary),
    rule: read('text-color-primary', FALLBACK_THEME.rule),
    fontFamily: read('font-family', FALLBACK_THEME.fontFamily),
  }
}

/**
 * 月历贴图的布局，按 512 像素的画布设计。
 * 模型正面 UV 让五边形外接圆占满整张贴图，五边形在各面的朝向不同，
 * 所以内容只放在内切圆（半径 256 × cos36° ≈ 207）里，不论五边形怎么转都不会出界。
 */
const DESIGN_SIZE = 512
const LAYOUT = {
  cellWidth: 45,
  cellHeight: 31,
  titleHeight: 46,
  yearHeight: 24,
  titleFont: 30,
  weekdayFont: 15,
  dayFont: 18,
  yearFont: 14,
  markRadius: 14,
  /** 今天画细圈，选中的日期画粗圈：层级靠线宽 */
  todayLine: 1.5,
  selectedLine: 3,
} as const

export interface DodecaFaceOptions {
  year: number
  /** 0 ~ 11 */
  month: number
  theme: DodecaTheme
  /** 今天，画一圈细线 */
  today?: Date
  /** 选中的日期，画一圈粗线 */
  selected?: Date
  /** 周起始日，1 ~ 7 对应周一 ~ 周日 */
  firstDayOfWeek?: number
}

/** 在 size × size 的画布上画一个月：月份名、星期表头、日期（固定 6 行）、年份 */
export function drawMonthFace(
  ctx: CanvasRenderingContext2D,
  size: number,
  { year, month, theme, today, selected, firstDayOfWeek = 1 }: DodecaFaceOptions
) {
  const L = LAYOUT
  const font = (weight: number, px: number) =>
    `${weight} ${px}px ${theme.fontFamily}`

  ctx.save()
  ctx.scale(size / DESIGN_SIZE, size / DESIGN_SIZE)
  ctx.fillStyle = theme.background
  ctx.fillRect(0, 0, DESIGN_SIZE, DESIGN_SIZE)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const gridWidth = L.cellWidth * 7
  const gridHeight = L.cellHeight * 7
  const top = (DESIGN_SIZE - (L.titleHeight + gridHeight + L.yearHeight)) / 2
  const left = (DESIGN_SIZE - gridWidth) / 2
  const gridTop = top + L.titleHeight
  const cellX = (col: number) => left + (col + 0.5) * L.cellWidth
  const cellY = (row: number) => gridTop + (row + 0.5) * L.cellHeight

  ctx.fillStyle = theme.primary
  ctx.font = font(500, L.titleFont)
  ctx.fillText(
    DODECA_MONTH_NAMES[month],
    DESIGN_SIZE / 2,
    top + L.titleHeight / 2
  )

  ctx.font = font(500, L.weekdayFont)
  getWeekdayNames(firstDayOfWeek).forEach((name, col) => {
    ctx.fillStyle = theme.textSecondary
    ctx.fillText(name, cellX(col), cellY(0))
  })

  ctx.strokeStyle = theme.rule
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(left, gridTop + L.cellHeight)
  ctx.lineTo(left + gridWidth, gridTop + L.cellHeight)
  ctx.stroke()

  getMonthCells(year, month, firstDayOfWeek).forEach((week, w) => {
    week.forEach(({ date, type }, col) => {
      if (type !== 'current-month') return
      const x = cellX(col)
      const y = cellY(w + 1)
      const isSelected = isSameDay(date, selected)
      const isToday = isSameDay(date, today)
      if (isSelected || isToday) {
        ctx.strokeStyle = theme.primary
        ctx.lineWidth = isSelected ? L.selectedLine : L.todayLine
        ctx.beginPath()
        ctx.arc(x, y, L.markRadius, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fillStyle = theme.primary
        ctx.font = font(500, L.dayFont)
      } else {
        const weekend = date.getDay() === 0 || date.getDay() === 6
        ctx.fillStyle = weekend ? theme.textSecondary : theme.text
        ctx.font = font(400, L.dayFont)
      }
      ctx.fillText(String(date.getDate()), x, y)
    })
  })

  ctx.fillStyle = theme.textSecondary
  ctx.font = font(400, L.yearFont)
  ctx.fillText(
    String(year),
    DESIGN_SIZE / 2,
    gridTop + gridHeight + L.yearHeight / 2
  )
  ctx.restore()
}
