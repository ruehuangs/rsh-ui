# 设计风格一：线框（Line Art）

> 状态：草案。第 12 节三项决策已定（2026-12-25），按第 11 节落地。

## 1. 定位

用线条组织界面，而不是用色块。组件的边界、层级和状态都通过线的粗细、虚实和颜色来表达。不使用阴影和渐变；大面积填充只允许出现在实心按钮上。

- 适合：工具型、文档型、表单录入型后台，以及信息密度高、需要克制的界面。
- 不适合：需要大面积铺品牌色的场景。

## 2. 原则

1. **边界清晰**：每个可交互控件都有可辨认的边界（轮廓线或实心色块），与背景的对比度 ≥ 3:1（WCAG 2.2 · 1.4.11 非文本对比度）。
2. **层级靠线宽**：常规线 1px，强调线 2px。层级不靠填充色，实心按钮除外。
3. **状态靠线的变化**：hover 时线变深，active 时线加粗，focus 时外加一圈焦点环，disabled 时变虚线。active、focus、disabled 至少有一处变化不依赖颜色（线宽、焦点环或虚实），色弱用户也能分辨；hover 只是指针反馈，可以只变色。
4. **无阴影、无渐变**：浮层靠轮廓线和遮罩区分层级。实心按钮是唯一允许的大面积色块。
5. **动效即画线**：元素出现时把线画出来，消失时把线收回。

## 3. 线

| CSS 变量                      | 值       | 用途                          |
| ----------------------------- | -------- | ----------------------------- |
| `--rsh-border-width`          | `1px`    | 控件轮廓、分隔线              |
| `--rsh-border-width-thick`    | `2px`    | 强调：type 按钮、选中、active |
| `--rsh-border-style`          | `solid`  | 默认                          |
| `--rsh-border-style-disabled` | `dashed` | 禁用                          |
| `--rsh-outline-width`         | `2px`    | 焦点环                        |
| `--rsh-outline-offset`        | `2px`    | 焦点环与轮廓线之间的间距      |

规则：

- 线宽变化用 `box-shadow: inset 0 0 0 1px <color>` 叠加，`border-width` 保持不变，避免控件尺寸跳动。
- 不使用 1.5px 这类非整数线宽：在 1x 屏上会发虚。图标是例外，见第 7 节。
- 虚线只表示“禁用”或“拖放区 / 占位”，不作装饰用。

## 4. 颜色

中性色用一组偏冷的墨色，主色只有一个。所有数值都已按 WCAG 公式验算，“纸色底”指页面背景 `#f7f7f5`。

### 中性色

| 角色              | 变量                             | 值        | 白底  | 纸色底 | 说明                                             |
| ----------------- | -------------------------------- | --------- | ----- | ------ | ------------------------------------------------ |
| 主要文字 / 强调线 | `--rsh-text-color-primary`       | `#1c1f24` | 16.52 | 15.41  | 标题、hover 后的轮廓线、默认实心按钮底色         |
| 常规文字          | `--rsh-text-color-regular`       | `#474c55` | 8.63  | 8.05   | 正文、按钮文字                                   |
| 次要文字          | `--rsh-text-color-secondary`     | `#5f6672` | 5.78  | 5.39   | 辅助说明                                         |
| 占位文字          | `--rsh-text-color-placeholder`   | `#6b717b` | 4.91  | 4.58   | 输入框 placeholder                               |
| 禁用文字          | `--rsh-text-color-disabled`      | `#a9aeb6` | 2.23  | —      | 禁用态不受对比度要求约束，靠虚线辅助识别         |
| 控件轮廓线        | `--rsh-border-color`             | `#7c828b` | 3.87  | 3.61   | 所有可交互控件的边界，hover 底色上为 3.46        |
| 禁用轮廓线        | `--rsh-border-color-light`       | `#a9aeb6` | —     | —      | 配合虚线使用                                     |
| 装饰分隔线        | `--rsh-border-color-lighter`     | `#d3d6db` | 1.46  | —      | 只用于表格内线、卡片内分组，不能作为控件唯一边界 |
| 弱分隔线          | `--rsh-border-color-extra-light` | `#e9ebee` | —     | —      | 斑马纹、区块底                                   |

| 角色     | 变量                       | 值        |
| -------- | -------------------------- | --------- |
| 页面背景 | `--rsh-bg-color-page`      | `#f7f7f5` |
| 组件背景 | `--rsh-bg-color`           | `#ffffff` |
| hover 底 | `--rsh-fill-color`         | `#f1f2f4` |
| 浅填充   | `--rsh-fill-color-light`   | `#f7f7f5` |
| 更浅填充 | `--rsh-fill-color-lighter` | `#fafaf9` |
| 空白填充 | `--rsh-fill-color-blank`   | `#ffffff` |

### 状态色

“light-9 底”是现有 `set-color-mix-level` 混入 90% 白色生成的浅底，用作 hover 背景。三列都要求 ≥ 4.5:1，因为状态色同时用作文字颜色。

| 类型      | 值        | 白底      | 纸色底 | light-9 底 |
| --------- | --------- | --------- | ------ | ---------- |
| `primary` | `#2a56d6` | 6.18      | 5.76   | 5.33       |
| `success` | `#1a7340` | 5.88      | 5.48   | 5.10       |
| `warning` | `#965600` | 5.79      | 5.40   | 5.03       |
| `danger`  | `#c93030` | 5.32      | 4.96   | 4.56       |
| `error`   | `#c93030` | 同 danger |        |            |
| `info`    | `#5f6672` | 5.78      | 5.39   | 5.07       |

现有色板（`#409eff`、`#67c23a`、`#e6a23c`、`#f56c6c`、`#909399`）在白底上的对比度只有 2.19 到 3.08，边框 `#dcdfe6` 只有 1.33。线框风格完全依靠线条和彩色文字承载信息，这些旧值无法满足要求，因此需要整体替换。

### 暗色（预留）

暗色主题在 `TECH-STACK.md` 中仍是 ⏳。先预留以下数值，均已在 `#16181c` 底上验算：

| 角色     | 值        | 对比度 |
| -------- | --------- | ------ |
| 背景     | `#16181c` | —      |
| 主要文字 | `#e6e8eb` | 14.48  |
| 常规文字 | `#b4b9c1` | 9.01   |
| 轮廓线   | `#6b717b` | 3.62   |
| 主色     | `#7d9cff` | 6.83   |

## 5. 形状与间距

- 圆角：`base` 从 `4px` 改为 `2px`，`small` 从 `2px` 改为 `0`，`round` 和 `circle` 不变。小圆角能让线条的转角交接更清楚。
- 尺寸：沿用 `component-size` 的 40 / 32 / 24px，间距基于 4px 网格。

## 6. 字体

沿用阿里巴巴普惠体 3.0。正文用 400，标题和按钮用 500，700 只用于数字强调。字重过重会盖过线条。

## 7. 图标

适用于将来的 `@rsh-ui/icons`。

- `viewBox="0 0 24 24"`，`fill="none"`，`stroke="currentColor"`，`stroke-width="1.5"`，`stroke-linecap="round"`，`stroke-linejoin="round"`。
- 内容放在中间 20×20 区域，四周各留 2px。
- 线宽随图标尺寸等比缩放，不使用 `vector-effect: non-scaling-stroke`：16px 图标显示为 1px 线，24px 显示为 1.5px，32px 显示为 2px，与组件线宽一致。另外，animejs 画线时遇到 `non-scaling-stroke` 需要每帧重新计算缩放，性能差。
- 只描边，不填充面。例外：直径 ≤ 8px 的选中指示（如 Radio 中心圆点）可以实心填充。

## 8. 组件规范

### Button（样板）

层级靠线宽：带 `type` 的按钮默认是 2px 线，加上 `plain` 变为 1px 细线版本。`plain`（朴素）弱化强调的语义保持不变。

| 状态             | default                                                                                               | `type`（primary 等）                                       | `type` + `plain`         |
| ---------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------ |
| 静态             | 1px `border-color` 线，常规文字，透明底                                                               | 2px 状态色线（1px border + 1px inset），状态色文字，透明底 | 1px 状态色线，状态色文字 |
| hover            | 线变为 `text-color-primary`，底色 `fill-color`                                                        | 底色 light-9                                               | 底色 light-9             |
| active           | 线加粗到 2px（inset）                                                                                 | 底色 light-8                                               | 线加粗到 2px（inset）    |
| `:focus-visible` | `outline: 2px solid` 主色，`outline-offset: 2px`（所有变体一致，包括实心）                            |                                                            |                          |
| disabled         | 1px `dashed` `border-color-light`，禁用文字，透明底，hover 和 active 无变化（所有变体一致，包括实心） |                                                            |                          |
| loading          | 左侧显示 1em 的 SVG 圆弧，用 CSS `stroke-dasharray` 动画；交互行为保持现状，只更换视觉                |                                                            |                          |

`round` 和 `circle` 只改变圆角，线的规则不变。

#### 实心按钮（`solid`）

- 新增 prop `solid?: boolean`，类名 `is-solid`。与 `plain` 同时设置时以 `solid` 为准。
- 用途：主要操作。一个视图（页面或对话框）内最多一个实心按钮，避免色块泛滥后线框风格失效。
- 样式：底色和 1px 边框同色，白字。底色与页面底的对比度最低为 4.96，不需要额外描线。
- hover：底色加深一级（dark-2，混入 20% 黑色）。
- active：底色再加深一级（dark-3，混入 30% 黑色），并在色块内侧画一圈 2px 白线（`box-shadow: inset 0 0 0 2px var(--rsh-bg-color)`）。这一圈是不依赖颜色的按下反馈，与其他按钮“active 时线加粗”的规则一致。
- 不带 `type` 时用墨色：静态 `text-color-primary`；hover 改为变浅（`text-color-regular`），因为墨色已接近黑色，再加深看不出变化；active 用 `color-black`。

各状态底色及白字对比度：

| 类型      | 静态      | hover     | active    | 白字对比度（静态 / hover / active） |
| --------- | --------- | --------- | --------- | ----------------------------------- |
| 无 `type` | `#1c1f24` | `#474c55` | `#000000` | 16.52 / 8.63 / 21                   |
| `primary` | `#2a56d6` | `#2245ab` | `#1d3c96` | 6.18 / 8.38 / 9.82                  |
| `success` | `#1a7340` | `#155c33` | `#12512d` | 5.88 / 8.04 / 9.37                  |
| `warning` | `#965600` | `#784500` | `#693c00` | 5.79 / 7.92 / 9.35                  |
| `danger`  | `#c93030` | `#a12626` | `#8d2222` | 5.32 / 7.45 / 8.81                  |
| `info`    | `#5f6672` | `#4c525b` | `#434750` | 5.78 / 7.88 / 9.31                  |

### 其他组件要点

- **Input**：1px 轮廓线。focus 时线变为主色并加粗到 2px（inset），不再额外加外圈焦点环，避免出现两层圈。
- **Checkbox**：1px 方框。选中时画出对勾路径（见第 9 节），方框内不填充底色。
- **Radio**：1px 圆。选中时中心显示 8px 实心点。
- **Switch**：轨道为线框，滑块为空心圆。开启时轨道线变为主色并加粗到 2px。
- **Tabs**：选中项底部显示 2px 线，未选中项无线。
- **Table**：外框 1px `border-color`，内线 `border-color-lighter`。表头不填色，下方用 1px `text-color-primary` 线。
- **Card / Dialog / Popover**：1px 轮廓线，无阴影。Dialog 用遮罩 `rgba(28, 31, 36, 0.4)` 区分层级。
- **Alert / Message**：左侧 2px 状态色竖线加 1px 外框，不用整块状态色底。

## 9. 动效

| 类型                                              | 时长      | 实现                         |
| ------------------------------------------------- | --------- | ---------------------------- |
| 状态过渡（颜色、线宽）                            | 120ms     | CSS `transition`，`ease-out` |
| 展开 / 收起                                       | 200ms     | CSS                          |
| 单条线循环（loading 圆弧）                        | 1s 循环   | CSS `stroke-dasharray` 动画  |
| 画线序列（图标入场、对勾、Result 插图、文档首页） | 300–400ms | animejs `createDrawable`     |

- animejs 只用于画线序列。能用 CSS 完成的效果不引入 animejs，这样没有画线动效的组件不会打包 animejs。
- 版本 `animejs@5.1.0`，MIT 许可证。`createDrawable` 给 SVG 几何元素（`path`、`line`、`polyline`、`rect` 等）加上 `draw` 属性，值为 `'起点 终点'`（0 到 1），对它做动画即可画线。
- 减弱动效：`prefers-reduced-motion: reduce` 时时长设为 0，直接显示终态。CSS 侧用 `@media`，animejs 侧用 `createScope` 的 `mediaQueries`；媒体查询的匹配状态变化时，scope 会自动重新执行。

画线逻辑统一封装在 `@rsh-ui/hooks` 中，组件不直接调用 animejs。以下代码已用 `tsc --strict` 对照 `animejs@5.1.0` 的类型检查通过：

```ts
// packages/hooks/use-line-draw/index.ts
import { animate, createDrawable, createScope, stagger } from 'animejs'
import { onBeforeUnmount, onMounted } from 'vue'
import type { Scope } from 'animejs'
import type { Ref } from 'vue'

export const useLineDraw = (target: Ref<SVGElement | undefined>) => {
  let scope: Scope | undefined

  // 只在 onMounted 中执行，SSR 下不会运行
  onMounted(() => {
    const el = target.value
    if (!el) return
    scope = createScope({
      root: el,
      mediaQueries: { reduce: '(prefers-reduced-motion: reduce)' },
    }).add((self) => {
      animate(createDrawable(el.querySelectorAll('[data-draw]')), {
        draw: ['0 0', '0 1'],
        duration: self?.matches.reduce ? 0 : 400,
        delay: stagger(60),
        ease: 'outQuad',
      })
    })
  })

  // revert 会清理 scope 内创建的全部动画
  onBeforeUnmount(() => scope?.revert())
}
```

## 10. 多风格切换

线框是第一种风格。后续风格采用运行时切换：每种风格是一组 CSS 变量，在各自的 class 作用域下覆盖。

- **默认风格**：线框的变量输出在 `:root, .rsh-style-line-art` 下（现有 `packages/theme-chalk/src/var.scss`）。同时挂在 class 上，是为了在其他风格的容器内还能局部切回线框。
- **其他风格**：每种风格一个入口 `packages/theme-chalk/src/styles/<name>.scss`，用同一套 SCSS mixin 生成变量，输出在 `.rsh-style-<name>` 下，单独产出 CSS 文件、按需引入，不进入 `index.css`。
- **组件 SCSS 只读变量**：一律通过 `getCssVar` 取值，不写死颜色、线宽、圆角、阴影。如果两种风格有结构上的差异（例如线框用描线，另一种风格用色块加阴影），先把差异抽成 token（如 `--rsh-button-shadow`），不在组件里按风格写分支。
- **色阶**：light-N、dark-N 在 SCSS 编译期为每种风格算好，一起输出。运行时只换变量，不重新计算颜色。
- **用法**：全局切换把 class 加在 `<html class="rsh-style-xxx">` 上；局部切换加在任意容器上，例如文档站并排对比用 `<section class="rsh-style-xxx">`。

- **浮层**：Dialog、Popover 等会 teleport 到 `body`，不在局部容器内，拿不到局部覆盖的变量。全局切换时把 class 放在 `<html>` 上；局部切换时，浮层组件需要提供附加 class 的入口，由使用方传入同一个风格 class。
- **编译期覆盖保留**：`common/var.scss` 中的 `!default` map 仍可通过 `@forward 'common/var' with (...)` 覆盖，供使用方改品牌色等定制，不用来切换风格。

选择运行时方案的原因：

- 一次构建产出全部风格，不需要按风格分别发包。
- 同一页面可以并排展示多种风格，文档站对比方便。
- 切换只改一个 class，不需要重新加载样式表。

## 11. 落地步骤

1. **Token**：在 `packages/theme-chalk/src/common/var.scss` 中替换 `$colors`、`$text-color`、`$border-color`、`$fill-color`、`$bg-color`、`$border-radius` 的值；新增 `$border-width`、`$border-style`、`$outline` 三个 map；新增 dark-3 色阶（`set-color-mix-level($type, 3, 'dark', $color-black)`），并在 `set-css-color-type` 中输出 `--rsh-color-<type>-dark-3`。`packages/theme-chalk/src/var.scss` 的选择器从 `:root` 改为 `:root, .rsh-style-line-art`。
2. **Button**：在 `packages/components/button/src/button.ts` 中新增 `solid` prop，组件加 `is-solid` 类名；按第 8 节修改 `packages/theme-chalk/src/button.scss`，`transition` 从 `0.1s` 改为 `120ms ease-out`；补 `solid` 的单测。
3. **Hook**：新增 `packages/hooks/use-line-draw`，并把 `animejs` 加到 `packages/hooks/package.json` 的 `dependencies`（根目录、`packages/components`、`packages/rsh-ui` 已添加）。第一个使用方是 Checkbox。
4. **许可证声明**：`es/` 和 `lib/` 只 import animejs，不打包进去；但 `dist/index.full.js` 会内联 animejs 代码。MIT 要求保留版权声明：构建时保留 animejs 源码头部的 `@license MIT` 注释，或在 dist 中附带第三方许可证文件。
5. **图标**：建 `@rsh-ui/icons` 时按第 7 节执行。
6. **示例**：在 play 和 docs 中各加一个风格示例页，docs 用第 10 节的局部 class 并排展示。

## 12. 决策记录（2026-12-25）

1. **实心按钮**：允许。通过 `solid` prop 提供，一个视图内最多一个，见第 8 节。
2. **多风格切换**：运行时 CSS 变量作用域覆盖，见第 10 节。
3. **动画库**：gsap 换成 animejs。gsap 使用 “Standard 'no charge' license”，不是 MIT；`dist/index.full.js` 内联后随 MIT 协议的 rsh-ui 一起分发，许可存在风险。animejs 是 MIT，与 rsh-ui 一致。
