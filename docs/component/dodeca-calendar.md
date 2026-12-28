<script setup>
import Basic from '../examples/dodeca-calendar/basic.vue'
import Model from '../examples/dodeca-calendar/model.vue'
import DateCell from '../examples/dodeca-calendar/date-cell.vue'
import Fold from '../examples/dodeca-calendar/fold.vue'
</script>

# DodecaCalendar 十二面体日历

把 12 个月贴在正十二面体的 12 个面上，可以拖拽旋转、展开成平面展开图，点任意一面推近到这个月，在月视图里选日期。月视图的用法与 Element 的 [Calendar](https://element.eleme.cn/#/zh-CN/component/calendar) 一致。

模型由 Blender 生成（`packages/components/dodeca-calendar/model/dodecahedron.py`），基于 [three.js](https://threejs.org/)（WebGL）渲染。

## 基础用法

按住拖拽旋转，松手后带惯性。点击某一面：十二面体先展开，再把这一面推近到铺满画面，然后显示这个月的月视图；点「返回」或按 Esc 拉远，回到十二面体。

<div class="demo"><Basic /></div>

<<< ../examples/dodeca-calendar/basic.vue

## 绑定值

`v-model` 绑定选中的日期，支持 `Date`、时间戳和 `yyyy-MM-dd` 字符串（按本地时间解析）。`v-model:month` 绑定推近的月份（1 ~ 12），设为 `null` 回到全貌；`v-model:year` 绑定年份。

在月视图里点上月 / 下月的日期，会一并切换到那个月；「今天」切到今天所在的月份并选中今天。选中的日期在月视图和十二面体上都画一圈粗线，今天画一圈细线。

<div class="demo"><Model /></div>

<<< ../examples/dodeca-calendar/model.vue

## 自定义内容

通过名为 `date-cell` 的作用域插槽自定义月视图单元格的内容，参数与 Element 的 `dateCell` 相同：`date` 是单元格的日期，`data` 包括 `type`、`isSelected`、`day`。`first-day-of-week` 设定周起始日，十二面体上的月历也跟着变。

<div class="demo"><DateCell /></div>

<<< ../examples/dodeca-calendar/date-cell.vue

## 展开与折叠

`folded` 为 `false` 时全貌平铺成展开图：四月、九月各是一朵“花”的中心，六月与七月相连。切换时先转回正对相机，再沿各条棱展开；动画结束触发 `finish`。展开图上同样可以点某一面推近。

系统开启“减弱动态效果”时不播放动画。

<div class="demo"><Fold /></div>

<<< ../examples/dodeca-calendar/fold.vue

## 外观

十二面体上月历的颜色和字体在挂载时从 CSS 变量读取：正面底色 `--rsh-bg-color`，棱线 `--rsh-border-color`（指针悬停的那一面用 `--rsh-text-color-primary`），月份名、今天和选中日期 `--rsh-color-primary`，日期 `--rsh-text-color-regular`，星期、周末和年份 `--rsh-text-color-secondary`，表头下方的线 `--rsh-text-color-primary`，背面 `--rsh-fill-color`，字体 `--rsh-font-family`。

容器默认是正方形（`aspect-ratio: 1 / 1`），设定高度后按容器取景，月视图铺满容器。

浏览器不支持 WebGL 时显示 `fallback` 插槽；此时设定 `month` 会直接显示月视图。

## API

### Attributes

| 属性                  | 说明                                                 | 类型                       | 默认值                   |
| --------------------- | ---------------------------------------------------- | -------------------------- | ------------------------ |
| model-value / v-model | 选中的日期                                           | `Date \| number \| string` | —                        |
| year / v-model:year   | 年份                                                 | `number`                   | 选中日期的年份，否则今年 |
| month / v-model:month | 推近显示的月份 1 ~ 12，`null` 为全貌                 | `number \| null`           | `null`                   |
| first-day-of-week     | 周起始日，1 ~ 7 对应周一 ~ 周日                      | `number`                   | `1`                      |
| folded                | 全貌是否折成十二面体，`false` 时为展开图             | `boolean`                  | `true`                   |
| duration              | 折叠 / 展开、推近 / 拉远的动画时长（ms），0 为不播放 | `number`                   | `1200`                   |
| draggable             | 折好后是否可以拖拽旋转                               | `boolean`                  | `true`                   |

### Events

| 事件名            | 说明                               | 类型                              |
| ----------------- | ---------------------------------- | --------------------------------- |
| update:modelValue | 在月视图里选中日期                 | `(date: Date) => void`            |
| update:year       | 年份变化（切换月份跨年）           | `(year: number) => void`          |
| update:month      | 推近 / 切换月份 / 拉远             | `(month: number \| null) => void` |
| finish            | 折叠 / 展开、推近 / 拉远的动画结束 | `() => void`                      |

### Slots

| 插槽名    | 说明                      | 参数                                                                                                                |
| --------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| date-cell | 月视图单元格的内容        | `{ date: Date, data: { type: 'prev-month' \| 'current-month' \| 'next-month', isSelected: boolean, day: string } }` |
| fallback  | 浏览器不支持 WebGL 时显示 | —                                                                                                                   |
