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
