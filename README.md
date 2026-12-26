# rsh-ui

Vue 3 组件库，目录结构参考 [element-plus](https://github.com/element-plus/element-plus)。

## 目录

```
rsh-ui
├── packages/                 # 源码（pnpm workspace）
│   ├── components/           # @rsh-ui/components  所有组件
│   │   └── button/
│   │       ├── src/          # button.vue / button.ts(props,emits) / use-button.ts ...
│   │       ├── style/        # index.ts(scss) / css.ts(css)，按需引入样式
│   │       ├── __tests__/    # 单测
│   │       └── index.ts      # withInstall 导出 RshButton
│   ├── constants/            # @rsh-ui/constants   常量（尺寸、事件名、key）
│   ├── directives/           # @rsh-ui/directives  自定义指令
│   ├── hooks/                # @rsh-ui/hooks       组合式函数（useNamespace 等）
│   ├── utils/                # @rsh-ui/utils       工具（withInstall 等）
│   ├── theme-chalk/          # @rsh-ui/theme-chalk 样式（SCSS + BEM mixins + CSS 变量）
│   └── rsh-ui/               # rsh-ui              对外发布的入口包
├── internal/
│   ├── build/                # 构建：rolldown 输出 es/ lib/ dist/ + d.ts
│   ├── build-utils/          # 构建公共：路径、常量、工具
│   └── eslint-config/        # @rsh-ui/eslint-config  ESLint flat config
├── play/                     # 本地调试 playground（vite）
├── docs/                     # 文档站（vitepress）
├── scripts/                  # gen-version / gc.sh 组件脚手架
├── typings/                  # 全局类型
├── .husky/                   # git hooks：pre-commit(lint-staged) / commit-msg(commitlint)
├── eslint.config.mjs
└── commitlint.config.mjs
```

技术栈及与 Element Plus 的对照见 [TECH-STACK.md](./TECH-STACK.md)。

## 命令

```bash
pnpm install          # 安装（会生成 version.ts 与 play/src/App.vue）
pnpm dev              # playground  http://localhost:3000
pnpm docs:dev         # 文档
pnpm test             # 单测
pnpm typecheck        # 类型检查
pnpm lint             # ESLint（lint:fix 自动修复）
pnpm format           # Prettier 格式化
pnpm build            # 构建到 dist/rsh-ui
pnpm gen <name>       # 新建组件骨架，如 pnpm gen input-number
```

## 发布

```bash
pnpm build
cd dist/rsh-ui && npm publish
```

## 约定

- 字体：阿里巴巴普惠体 3.0，字体文件不入库；本地调试把 woff2 放到 `play/public/fonts/` 或在本机安装字体，详见 docs/guide/quickstart.md
- 类名前缀 `rsh-`，BEM：`rsh-button__text--xxx`，状态 `is-disabled`
- 组件名 `RshXxx`，`defineOptions({ name: 'RshXxx' })`
- 提交信息：`type(scope): subject`，scope 为 `packages/*`、`internal/*` 目录名或 docs / play / project / style / ci / types / deps；组件改动写 `feat(components): [button] xxx`
- 新组件：`pnpm gen xxx` → 写组件 → `packages/rsh-ui/component.ts` 注册 → `typings/global.d.ts` 加类型
