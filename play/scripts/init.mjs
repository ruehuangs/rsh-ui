// 首次安装时由 app.example.vue 生成 src/App.vue（已 gitignore，可随意改）
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const app = resolve(root, 'src/App.vue')

if (!existsSync(app)) {
  mkdirSync(resolve(root, 'src'), { recursive: true })
  copyFileSync(resolve(root, 'app.example.vue'), app)
}
