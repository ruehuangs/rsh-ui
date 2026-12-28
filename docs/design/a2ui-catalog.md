# A2UI 组件目录：缺失组件记录

> 状态：记录（2026-12-28）。新增或修改对应的 rsh-ui 组件时同步更新本文。
>
> 数据来源：`@a2ui/web_core@0.19.1` 自带的 A2UI 1.0 基础目录（`catalogId` 为 `https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json`）。

## 1. 背景

`RshChat` 通过 AG-UI 收到 A2UI 消息（`ACTIVITY_SNAPSHOT`，`activityType: 'a2ui-surface'`，`content.a2ui_operations`），前端按组件目录把 JSON 描述渲染成界面。用户在界面上的操作通过 `runAgent({ forwardedProps: { a2uiAction: { userAction } } })` 发回 agent。

已定（2026-12-28）：

1. 解析引擎用官方 `@a2ui/web_core`，不自己实现。
2. 协议版本 1.0。
3. rsh-ui 还没有的组件，先在 surface 内用原生元素实现；rsh-ui 做出对应组件后再替换。

渲染层（计划中的 `RshA2uiSurface`）还没有实现。本文记录基础目录的 18 个组件里，哪些 rsh-ui 已经有、哪些缺、缺的先怎么用原生元素顶上、将来换成什么组件。

## 2. 总览

“示例用量”统计自 `@a2ui/web_core@0.19.1` 中 `src/v1_0/schemas/catalogs/basic/examples/` 的 43 个官方示例：前一个数是出现次数，括号里是用到它的示例数。

状态：✅ 已有 · 🟡 部分 · ⏳ 缺 · ➖ 不单独做 rsh-ui 组件

| A2UI 组件     | 示例用量 | 状态 | 先用的原生实现                                                   | 将来的 rsh-ui 组件                  | 优先级 |
| ------------- | -------- | ---- | ---------------------------------------------------------------- | ----------------------------------- | ------ |
| Text          | 241 (43) | ⏳   | `<span>`                                                         | Text                                | P0     |
| Column        | 98 (41)  | ➖   | `display: flex; flex-direction: column` 的 `<div>`               | —                                   | —      |
| Row           | 84 (35)  | ➖   | `display: flex` 的 `<div>`                                       | —                                   | —      |
| Card          | 35 (35)  | ⏳   | 带 1px 轮廓线的 `<div>`                                          | Card                                | P0     |
| Icon          | 32 (20)  | ⏳   | 没有原生元素可用，先显示占位框                                   | `@rsh-ui/icons`                     | P0     |
| Button        | 30 (19)  | 🟡   | —（用 `RshButton`）                                              | `RshButton` 补无边框变体            | P0     |
| Divider       | 17 (16)  | ⏳   | `<hr>`                                                           | Divider                             | P1     |
| Image         | 13 (13)  | ⏳   | `<img>` 加 `object-fit`                                          | Image、Avatar                       | P1     |
| TextField     | 12 (6)   | ⏳   | `<input>`、`<textarea>`                                          | Input、InputNumber                  | P1     |
| List          | 3 (3)    | ➖   | flex 布局的 `<div>`，可滚动                                      | —                                   | —      |
| CheckBox      | 2 (2)    | ⏳   | `<input type="checkbox">`                                        | Checkbox                            | P1     |
| ChoicePicker  | 2 (2)    | ⏳   | `<fieldset>` 加 radio / checkbox；chips 用 `aria-pressed` 的按钮 | RadioGroup、CheckboxGroup、CheckTag | P1     |
| DateTimeInput | 2 (2)    | ⏳   | `<input type="date">`、`time`、`datetime-local`                  | DatePicker、TimePicker              | P2     |
| Modal         | 2 (2)    | ⏳   | `<dialog>` 加 `showModal()`                                      | Dialog                              | P1     |
| Video         | 1 (1)    | ➖   | `<video controls>`                                               | —                                   | —      |
| Slider        | 1 (1)    | ⏳   | `<input type="range">`                                           | Slider                              | P2     |
| AudioPlayer   | 1 (1)    | ➖   | `<audio controls>`                                               | —                                   | —      |
| Tabs          | 1 (1)    | ⏳   | `role="tab"` 的按钮加 `role="tabpanel"` 的面板                   | Tabs                                | P2     |

优先级：

- **P0**：多数界面都会用到，而原生实现明显不够（Icon 没有原生替代；Button 缺变体），或者需要统一线框风格的排版（Text、Card）。
- **P1**：原生实现能用，但样式、校验提示与线框规范不一致。表单类组件在这一档。
- **P2**：示例里很少用到，原生实现可以撑较长时间。

缺口合计：Button 缺 1 个变体；需要新做 13 个 rsh-ui 组件（按上表最后一列，Image 与 Avatar、Input 与 InputNumber、RadioGroup 与 CheckboxGroup 与 CheckTag、DatePicker 与 TimePicker 分别算）加一套图标；Row、Column、List、Video、AudioPlayer 用原生实现即可。

Element Plus 的 `el-row` / `el-col` 是 24 栅格，和 A2UI 的 Row / Column（flex 加 `weight`）语义不同，不拿来对应。

## 3. 所有组件共有的能力

渲染层对每个组件都要处理以下几项，替换成 rsh-ui 组件时保持不变：

- **动态值**：大多数属性可以是字面量、数据绑定 `{ "path": "/user/name" }` 或函数调用（如 `formatString`）。解析由 `@a2ui/web_core` 完成，组件拿到的是解析后的值。
- **双向绑定**：输入类组件（TextField、CheckBox、ChoicePicker、Slider、DateTimeInput）的 `value` 通常是 `{ path }`，用户输入后写回数据模型。
- **`weight`**：只在 Row / Column 的直接子元素上生效，等同于 `flex-grow`。
- **`@accessibility`**：`label` 对应 `aria-label`，`description` 对应 `aria-describedby`。
- **`@checks`**：Button、TextField、CheckBox、ChoicePicker、Slider、DateTimeInput 支持校验规则（`condition` 加 `message`）。规则函数（`required`、`regex`、`length`、`numeric`、`email`）由 web_core 的基础目录提供，渲染层负责把错误提示显示出来。Button 带 `@checks` 时怎么表现，实现时对照 web_core 确认。
- **`action`**：二选一。`event`（`name`、`context`、`userMessage`）发给 agent；`functionCall` 在本地执行，例如 `openUrl`。

## 4. 逐个说明

### Button（🟡 缺无边框变体）

- 属性：`child`（通常是 Text，仅图标按钮才用 Icon）、`variant`（`default`、`primary`、`borderless`，默认 `default`）、`action`（必填）。
- 映射：
  - `default` 对应 `RshButton` 默认样式。
  - `primary` 的语义是“主要操作”，与线框规范第 8 节的实心按钮一致。`solid` prop 落地前先映射为 `type="primary"`，落地后改为 `type="primary" solid`。
  - `borderless` 没有对应：A2UI 的定义是“没有边框和背景，看起来像可点击的链接”。
- **待定**：线框规范第 2 节第 1 条要求每个可交互控件都有可辨认的边界。无边框按钮与这条冲突，需要先定方案，例如用下划线作为“线”、hover 时显示 1px 轮廓线，并保留 2px 焦点环。

### Icon（⏳，P0）

- 属性：`name`，只能从下列 59 个名称中选：

  `accountCircle`、`add`、`arrowBack`、`arrowForward`、`attachFile`、`calendarToday`、`call`、`camera`、`check`、`close`、`delete`、`download`、`edit`、`event`、`error`、`fastForward`、`favorite`、`favoriteOff`、`folder`、`help`、`home`、`info`、`locationOn`、`lock`、`lockOpen`、`mail`、`menu`、`moreVert`、`moreHoriz`、`notificationsOff`、`notifications`、`pause`、`payment`、`person`、`phone`、`photo`、`play`、`print`、`refresh`、`rewind`、`search`、`send`、`settings`、`share`、`shoppingCart`、`skipNext`、`skipPrevious`、`star`、`starHalf`、`starOff`、`stop`、`upload`、`visibility`、`visibilityOff`、`volumeDown`、`volumeMute`、`volumeOff`、`volumeUp`、`warning`

- 原生实现：没有可替代的元素。先显示一个 1em 的空心方框（1px `border-color` 线），加 `role="img"` 和 `aria-label`（取 `name`），保证仅图标按钮仍然有可访问名称。
- 将来：`@rsh-ui/icons`，按线框规范第 7 节绘制（24×24 viewBox、1.5 线宽、只描边）。第一批覆盖这 59 个名称。

### Text（⏳，P0）

- 属性：`text`、`variant`（`caption`、`body`，默认 `body`）。示例里 `caption` 77 次、`body` 51 次。
- 原生实现：`<span>`。`body` 用 `font-size-base` 加 `text-color-regular`；`caption` 用 `font-size-small` 加 `text-color-secondary`。
- **Markdown**：A2UI 规定 `text` 支持简单 Markdown（不含 HTML、图片、链接），示例里有 `"# Contact Us"` 这样的写法。目前已决定先不做 Markdown，按纯文本显示，标记符号会原样出现。以后要支持时，输出必须经过 DOMPurify 过滤。

### Card（⏳，P0）

- 属性：`child`（单个子组件，多个内容要先包一层 Row / Column）。
- 原生实现：`<div>`，1px `border-color` 轮廓线，圆角 `border-radius-base`，无阴影（线框规范第 8 节）。

### Divider（⏳，P1）

- 属性：`axis`（`horizontal`、`vertical`，默认 `horizontal`）。
- 原生实现：横向用 `<hr>`，纵向用带左边框的 `<div>`，颜色 `border-color-lighter`（线框规范第 4 节：装饰分隔线不能作为控件边界）。

### Image（⏳，P1）

- 属性：`url`、`description`（替代文本）、`fit`（`contain`、`cover`、`fill`、`none`、`scaleDown`，默认 `fill`）、`variant`（`icon`、`avatar`、`smallFeature`、`mediumFeature`、`largeFeature`、`header`，默认 `mediumFeature`）。
- 原生实现：`<img>`，`fit` 对应 `object-fit`（`scaleDown` 即 `scale-down`），`description` 作为 `alt`。`variant` 需要一组尺寸 token，`avatar` 用 `border-radius-circle`。
- 将来：Image；`avatar` 变体对应 Avatar。

### TextField（⏳，P1）

- 属性：`label`、`value`、`placeholder`、`variant`（`shortText`、`longText`、`number`、`obscured`，默认 `shortText`）、`@checks`。
- 原生实现：`shortText` 用 `<input type="text">`，`longText` 用 `<textarea>`，`number` 用 `<input type="number">`，`obscured` 用 `<input type="password">`。`label` 用 `<label>` 关联。
- 样式：1px 轮廓线；focus 时线变为主色并加粗到 2px（inset），不加外圈焦点环（线框规范第 8 节）。`RshChat` 的输入框已按这条实现，可以复用。
- 注意：`number` 变体的 `value` 仍然是字符串（DynamicString）。换成 InputNumber 时要在数字和字符串之间转换。

### CheckBox（⏳，P1）

- 属性：`label`、`value`（布尔值）。
- 原生实现：`<label>` 包 `<input type="checkbox">`。
- 将来：Checkbox。线框规范：1px 方框，选中时画出对勾路径，不填充底色；它是 `use-line-draw` 的第一个使用方。

### ChoicePicker（⏳，P1）

- 属性：`label`、`options`（`{ label, value }[]`）、`value`、`variant`（`mutuallyExclusive` 单选、`multipleSelection` 多选，默认 `mutuallyExclusive`）、`displayStyle`（`checkbox`、`chips`，默认 `checkbox`）、`filterable`（默认 `false`）。
- 原生实现：`<fieldset>` 加 `<legend>`；单选用 radio，多选用 checkbox；`chips` 用一组 `aria-pressed` 的按钮；`filterable` 时上方加一个过滤输入框。
- 注意：`value` 即使在单选时也是**字符串数组**，换成 RadioGroup 时要在单个值和数组之间转换。
- 将来：RadioGroup、CheckboxGroup，`chips` 对应 CheckTag。线框规范：Radio 是 1px 圆，选中时中心显示 8px 实心点。
- **待定**：`chips` 的样式线框规范没有规定。两个用到 ChoicePicker 的官方示例都是 `chips`。

### Modal（⏳，P1）

- 属性：`trigger`（点击后打开弹窗的组件，通常是 Button）、`content`（弹窗内容）。
- 原生实现：`<dialog>` 加 `showModal()`，Esc 关闭；1px 轮廓线，无阴影，遮罩 `rgba(28, 31, 36, 0.4)`（线框规范第 8 节）。
- 将来：Dialog。它会 teleport 到 `body`，需要能传入风格 class（线框规范第 10 节“浮层”）。

### DateTimeInput（⏳，P2）

- 属性：`value`（ISO 8601 字符串，未设置时为空串）、`enableDate`、`enableTime`（都默认 `false`）、`min`、`max`、`label`。
- 原生实现：只开日期用 `<input type="date">`，只开时间用 `<input type="time">`，都开用 `<input type="datetime-local">`。两者都为 `false` 时的行为，实现时对照 web_core 确认。
- 将来：DatePicker、TimePicker。按 TECH-STACK 需要先引入 `dayjs`（目前为 ⏳）；原生实现不需要新增依赖。

### Slider（⏳，P2）

- 属性：`label`、`min`（默认 0）、`max`（必填）、`value`（数字）、`steps`。
- 原生实现：`<input type="range">`。
- 注意：`steps` 是区间被分成的**段数**，不是步长。步长为 `(max - min) / steps`；不设 `steps` 时连续取值。
- **待定**：线框规范没有 Slider 的样式。

### Tabs（⏳，P2）

- 属性：`tabs`（`{ title, child }[]`，至少一项）。
- 原生实现：`role="tablist"` 下放 `role="tab"` 的按钮，配合 `role="tabpanel"`；左右方向键切换。
- 将来：Tabs。线框规范：选中项底部 2px 线，未选中项无线。

### Row、Column、List（➖）

- Row / Column 属性：`children`、`justify`、`align`。List 属性：`children`、`direction`（`vertical`、`horizontal`）、`align`。
- `children` 可以是子组件 id 数组，也可以是模板 `{ componentId, path }`，按数据模型里的列表生成子项；模板展开由 web_core 完成。
- 取值是驼峰写法，要换成 CSS 值：`start` 对应 `flex-start`，`spaceBetween` 对应 `space-between`，依此类推。Column 的 `justify` 允许 `stretch`，在 flex 布局里等同于 `flex-start`。
- 不做成 rsh-ui 组件，原生 flex 即可。

### Video、AudioPlayer（➖）

- Video 属性：`url`、`posterUrl`；AudioPlayer 属性：`url`、`description`。
- 原生实现：`<video controls>`、`<audio controls>`，`description` 用作可访问名称。

## 5. 安全

- 组件树来自 agent，属于不可信输入。只渲染目录里登记过的组件，不执行 agent 给出的代码，不用 `v-html` 插入未过滤的内容。
- `url`、`posterUrl` 以及 `openUrl` 的参数都来自 agent：只允许 `http:`、`https:`，拒绝 `javascript:` 等协议；`openUrl` 在新窗口打开时加 `noopener`。

## 6. 建议的落地顺序

1. `@rsh-ui/icons`：先覆盖第 4 节的 59 个名称。
2. Button 无边框变体：先定设计（见 Button 的“待定”），再实现。
3. Text、Card、Divider。
4. Input、Checkbox、RadioGroup、CheckboxGroup、Dialog。
5. Image、Avatar、CheckTag、Tabs、Slider、DatePicker、TimePicker。

替换方式：目录实现按 A2UI 组件名一一对应。某个 rsh-ui 组件做好后，只把对应组件名的原生实现换掉，属性映射和第 3 节的公共能力保持不变；同时把第 2 节表格里的状态改成 ✅。

## 7. 待定事项

1. Button `borderless` 与线框规范“可交互控件必须有边界”的冲突。
2. ChoicePicker `chips` 的样式。
3. Slider 的样式。
4. Text 的 Markdown：已决定暂不支持，以后支持时需引入 Markdown 解析和 DOMPurify。
