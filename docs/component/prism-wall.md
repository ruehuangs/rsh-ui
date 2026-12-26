<script setup>
import Basic from '../examples/prism-wall/basic.vue'
import Pattern from '../examples/prism-wall/pattern.vue'
import Custom from '../examples/prism-wall/custom.vue'
import Camera from '../examples/prism-wall/camera.vue'
</script>

# PrismWall 三棱柱墙

由一排排正三棱柱组成的墙。每个三棱柱只能绕自身的竖直中心轴旋转，三个侧面颜色不同，通过让每个棱柱转出不同的面来拼出图案。基于 [three.js](https://threejs.org/)（WebGL）渲染。

## 基础用法

`pattern` 传字符串数组时，每个字符对应一个棱柱：`'1'` 是面 1，`'2'` 是面 2，其余字符都是面 0。

<div class="demo"><Basic /></div>

<<< ../examples/prism-wall/basic.vue

## 切换图案

`pattern` 还可以是数字矩阵或 `(row, col) => face` 函数。图案变化时，棱柱从左上到右下依次翻转，始终朝同一方向转，转过的面数取最少；全部转到位后触发 `finish`。

矩阵和字符串数组比墙小时居中摆放，比墙大时裁掉四周。

<div class="demo"><Pattern /></div>

<<< ../examples/prism-wall/pattern.vue

## 数量与颜色

`columns` / `rows` 设定横向 / 纵向的棱柱数量，`colors` 依次设定面 0 / 1 / 2 的颜色，`edge-color` 设定竖棱圆角和上下底面的颜色。颜色支持 three.js `Color` 能解析的 CSS 写法，如 `#rrggbb`、`rgb()`、`hsl()` 和颜色名，不支持 `var()`。

<div class="demo"><Custom /></div>

<<< ../examples/prism-wall/custom.vue

## 相机

`camera-position` 设定相机位置，`camera-target` 设定注视点，`fov` 设定垂直视角。坐标以墙面中心为原点，x 向右、y 向上，墙面朝 +z。不传 `camera-position` 时相机正对墙面，并按容器尺寸自动取景。

容器没有设定高度时按墙面比例撑开；设定了高度则以设定为准。

<div class="demo"><Camera /></div>

<<< ../examples/prism-wall/camera.vue

## API

### PrismWall Attributes

| 属性            | 说明                                             | 类型                                                             | 默认值                              |
| --------------- | ------------------------------------------------ | ---------------------------------------------------------------- | ----------------------------------- |
| columns         | 横向棱柱数量（列数）                             | `number`                                                         | `16`                                |
| rows            | 纵向棱柱数量（行数）                             | `number`                                                         | `12`                                |
| colors          | 三个侧面的颜色，依次为面 0 / 1 / 2               | `[string, string, string]`                                       | `['#f1ece4', '#e2483d', '#1e3557']` |
| edge-color      | 竖棱圆角与上下底面的颜色                         | `string`                                                         | `'#2b2b2e'`                         |
| pattern         | 要展示的图案，第 0 行在最上方                    | `number[][] \| string[] \| (row: number, col: number) => number` | 全部为面 0                          |
| camera-position | 相机位置 `[x, y, z]`；不传时正对墙面自动取景     | `[number, number, number]`                                       | —                                   |
| camera-target   | 相机注视点                                       | `[number, number, number]`                                       | `[0, 0, 0]`                         |
| fov             | 相机垂直视角（度）                               | `number`                                                         | `35`                                |
| duration        | 单个棱柱转过一个面的时长（ms），`0` 为不播放动画 | `number`                                                         | `600`                               |
| stagger         | 相邻棱柱开始翻转的间隔（ms）                     | `number`                                                         | `30`                                |

系统开启“减弱动态效果”（`prefers-reduced-motion: reduce`）时不播放翻转动画，直接显示图案。

### PrismWall Events

| 事件名 | 说明                     | 类型         |
| ------ | ------------------------ | ------------ |
| finish | 所有棱柱都转到当前图案时 | `() => void` |

### PrismWall Slots

| 插槽名   | 说明                      |
| -------- | ------------------------- |
| fallback | 浏览器不支持 WebGL 时显示 |

### 无障碍

画布本身不提供文字信息。图案有含义时，在组件上加 `role="img"` 和 `aria-label` 描述它。
