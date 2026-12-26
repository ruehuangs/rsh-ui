# 快速开始

## 安装

```bash
pnpm add rsh-ui
```

## 完整引入

```ts
import { createApp } from 'vue'
import RshUI from 'rsh-ui'
import 'rsh-ui/dist/index.css'
import App from './App.vue'

createApp(App).use(RshUI).mount('#app')
```

## 按需引入

```ts
import { RshButton } from 'rsh-ui'
import 'rsh-ui/es/components/button/style/css'
```

## Volar 类型提示

```json
// tsconfig.json
{
  "compilerOptions": {
    "types": ["rsh-ui/global"]
  }
}
```

## 字体

默认字体为 [阿里巴巴普惠体 3.0](https://www.alibabafonts.com/)，未加载时回退到系统字体（`--rsh-font-family`）。

字体授权允许免费商用，但**不允许再分发字体文件**，因此 rsh-ui 不内置字体文件，需要二选一：

1. 用户设备安装字体：无需额外配置。
2. 网页加载：从官网下载字体，把 `AlibabaPuHuiTi-3-55-Regular.woff2`、`AlibabaPuHuiTi-3-65-Medium.woff2`、`AlibabaPuHuiTi-3-85-Bold.woff2` 放到站点静态目录（如 `public/fonts`），再声明 `@font-face`：

```scss
@use 'rsh-ui/theme-chalk/src/mixins/font' as *;

// 默认字重 400 / 500 / 700，可传第二个参数，如 (400, 500, 600, 700)
@include font-face-puhuiti('/fonts');
```

自定义字体：

```scss
@use 'rsh-ui/theme-chalk/src/common/var.scss' with (
  $font-family: "'Inter', 'PingFang SC', sans-serif"
);
@use 'rsh-ui/theme-chalk/src/index.scss';
```

或直接覆盖 CSS 变量：

```css
:root {
  --rsh-font-family: 'Inter', 'PingFang SC', sans-serif;
}
```
