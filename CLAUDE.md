# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

rsh-ui 是 Vue 3 + TypeScript 组件库，目录结构与工具链参考 Element Plus。README、文档和代码注释都用中文，修改时保持一致。

## 命令

需要 Node >= 22.13 和 pnpm。

```bash
pnpm install          # postinstall 生成 packages/rsh-ui/version.ts 与 play/src/App.vue（均已 gitignore）
pnpm dev              # playground（play/，vite），http://localhost:3000
pnpm docs:dev         # VitePress 文档站
pnpm test             # vitest（watch 模式）
pnpm vitest run packages/components/button            # 只跑一个组件的测试，单次运行
pnpm vitest run -t "renders"                          # 按测试名过滤
pnpm typecheck        # vue-tsc web + tsc node + vue-tsc vitest
pnpm lint             # eslint，--max-warnings 0（lint:fix 自动修复）
pnpm format           # prettier
pnpm build            # 完整构建到 dist/rsh-ui（发布：cd dist/rsh-ui && npm publish）
pnpm build:theme      # 只构建 theme-chalk
pnpm gen <kebab-name> # 生成组件骨架（scripts/gc.sh）
```

测试只收集 `packages/**/__tests__/**/*.test.ts`，运行环境为 happy-dom。

## 架构

### workspace 包只有源码

`packages/*`（`@rsh-ui/components`、`constants`、`directives`、`hooks`、`utils`、`theme-chalk`）和 `internal/*` 都是私有 workspace 包，`main` 指向 `.ts` 源码。只发布 `packages/rsh-ui`，且发布的是构建产物 `dist/rsh-ui`。`tsconfig.base.json` 的 paths 以及 `play/vite.config.mts`、`docs/.vitepress/config.mts` 的 vite alias 把 `rsh-ui` 指向 `packages/rsh-ui/index.ts`，所以 play 和 docs 直接引用组件源码，改动即热更新。

### 组件结构（`packages/components/<name>/`）

- `src/<name>.ts`：导出 `XxxProps` 接口、`xxxEmits` 对象（运行时校验）及相关类型和常量。
- `src/<name>.vue`：`defineOptions({ name: 'RshXxx' })`、`withDefaults(defineProps<XxxProps>(), …)`、`defineEmits(xxxEmits)`。类名一律由 `useNamespace('<name>')` 生成（`ns.b()`、`ns.e()`、`ns.m()`、`ns.is()`），得到 `rsh-xxx__el--mod` / `is-state`。
- `index.ts`：`withInstall(Main, { Sub… })`；子组件用 `withNoopInstall`，由主组件的 install 统一注册。
- `style/index.ts` 引入 SCSS 源码，`style/css.ts` 引入构建后的 CSS，两者都先引入 `components/base/style`。样式本身写在 `packages/theme-chalk/src/<name>.scss`，不在组件目录里。
- 较复杂的逻辑放在纯 `.ts` 模块中，不挂载组件也能单测（见 `prism-wall/src/{pattern,text,clock,geometry,scene}.ts`）。

新增组件：运行 `pnpm gen <name>`（会同时追加到 `packages/components/index.ts` 和 `packages/theme-chalk/src/index.scss`）。之后在 `packages/rsh-ui/component.ts` 注册（函数式组件和指令放 `plugin.ts`），在 `typings/global.d.ts` 加类型，新增 `docs/component/<name>.md` 和 `docs/examples/<name>/*.vue`，并在 `docs/.vitepress/config.mts` 加侧边栏条目。

### 主题（`packages/theme-chalk`）

- BEM mixin `b`、`e`、`m`、`when`（`mixins/mixins.scss`）和 `getCssVar(...)`（`mixins/function.scss`）用于生成选择器和 `--rsh-*` 变量引用。
- 设计 token 是 `src/common/var.scss` 中的 `!default` map，由 `src/var.scss` 输出为 `:root` 上的 CSS 变量。
- 组件 SCSS 只能通过 `getCssVar` 取值，不要写死颜色、线宽、圆角、阴影，因为运行时风格切换依赖这一点（`docs/design/line-art.md` 第 10 节）。
- `buildfile.ts` 把每个 `src/*.scss` 编译为 `rsh-<name>.css`（`index`、`base`、`var` 保留原名），用 lightningcss 压缩，并把 `dist/` 和 `src/` 一起拷贝到 `dist/rsh-ui/theme-chalk`。

### 构建（`internal/build/buildfile.ts`）

用 rolldown 并行执行以下步骤，路径和工具函数来自 `@rsh-ui/build-utils`：

1. 用 `rolldown-plugin-dts`（vue-tsc，`tsconfig.web.json`）生成类型声明，之后拷贝进 `es/` 和 `lib/`。
2. 按文件输出 ESM（`es/*.mjs`）和 CJS（`lib/*.js`），`preserveModules`，根目录为 `packages/rsh-ui`。
3. 全量包 `dist/index.full(.min).{js,mjs}`（UMD 与 ESM）。
4. 主题构建。

external 由 `packages/rsh-ui/package.json` 的 `dependencies` 和 `peerDependencies` 决定。全量包只外置 peerDependencies，其余依赖会被内联。`RshUIAlias` 插件把 `@rsh-ui/theme-chalk/*` 的 import 改写为 `rsh-ui/theme-chalk/*`。

## 依赖规则（TECH-STACK.md）

- 组件里 import 的运行时依赖必须加到 `packages/rsh-ui/package.json` 的 `dependencies`（构建时随之 external），以及实际使用它的子包。只用于开发的依赖加到根 `package.json`。Lint 插件加到 `internal/eslint-config`。
- `@ag-ui/client` 是例外：可选 peerDependency（`peerDependenciesMeta.optional`），组件和 hook 只能 `import type`，运行时只调用传入的 agent 实例的方法，不进入任何构建产物。只用于 Chat 和 `useAgentChat`。
- `three` 只用于 PrismWall 和 DodecaCalendar。`animejs` 只用于 SVG 画线序列，必须封装在 `@rsh-ui/hooks` 的 hook 中（计划中的 `use-line-draw`），组件不直接调用。能用 CSS 完成的效果不用 animejs。
- 引入或移除技术栈时，同步更新 `TECH-STACK.md` 的状态表。

## 设计规范

`docs/design/line-art.md` 是视觉规范的依据：token、经 WCAG 验算的颜色、线宽与状态规则、Button 各状态（含计划中的 `solid` prop）以及动效规则。第 11 节列出待落地的步骤。修改主题 token 或组件样式前先读它。

## 约定

- 提交信息由 commitlint 校验：`type(scope): subject`，header 不超过 72 个字符，type 和 scope 小写。scope 必须是 `packages/` 或 `internal/` 下的目录名，或 `docs`、`play`、`project`、`style`、`ci`、`types`、`deps` 之一。组件改动写成 `feat(components): [button] subject`。type 在 conventional 标准集合之外还允许 `improvement` 和 `release`。
- husky pre-commit 运行 lint-staged（eslint --fix + prettier）。
- ESLint 强制 `consistent-type-imports`。按惯例 `import type` 单独一组，放在值 import 之后。`no-console` 为 warning，`internal/`、`scripts/`、测试和构建脚本除外。
- 阿里巴巴普惠体字体文件不得入库或打包，授权不允许再分发。本地调试时放到已 gitignore 的 `play/public/fonts/`。
- DodecaCalendar 的模型 `src/model.ts`（glb 的 base64）由 `model/dodecahedron.py` 生成，不要手改：`/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python packages/components/dodeca-calendar/model/dodecahedron.py`。节点名（`face-XX`、`hinge-XX`）和材质名（`dodeca-front`）是脚本与 `src/dodeca-model.ts` 之间的约定。
- happy-dom 没有 WebGL，涉及 three.js 的测试需要 mock `WebGLRenderer`（见 `prism-wall/__tests__/scene.test.ts`）。运行时 WebGL 不可用时，`RshPrismWall` 显示 `fallback` 插槽。
