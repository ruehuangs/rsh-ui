import path from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const pkgRoot = path.resolve(import.meta.dirname, '../packages')

export default defineConfig({
  resolve: {
    alias: [
      // 直接引源码，改组件即热更新
      {
        find: /^rsh-ui$/,
        replacement: path.resolve(pkgRoot, 'rsh-ui/index.ts'),
      },
    ],
  },
  server: {
    port: 3000,
    host: true,
  },
  plugins: [vue()],
})
