import path from 'node:path'
import { defineConfig } from 'vitepress'

const pkgRoot = path.resolve(import.meta.dirname, '../../packages')

export default defineConfig({
  title: 'rsh-ui',
  description: 'A Component Library for Vue 3',
  lang: 'zh-CN',
  themeConfig: {
    nav: [
      { text: '指南', link: '/guide/quickstart' },
      { text: '组件', link: '/component/button' },
    ],
    sidebar: {
      '/guide/': [
        {
          text: '基础',
          items: [{ text: '快速开始', link: '/guide/quickstart' }],
        },
      ],
      '/component/': [
        {
          text: 'Basic 基础组件',
          items: [{ text: 'Button 按钮', link: '/component/button' }],
        },
        {
          text: 'Display 展示组件',
          items: [
            { text: 'PrismWall 三棱柱墙', link: '/component/prism-wall' },
            {
              text: 'DodecaCalendar 十二面体日历',
              link: '/component/dodeca-calendar',
            },
          ],
        },
        {
          text: 'AI 组件',
          items: [{ text: 'Chat 对话', link: '/component/chat' }],
        },
      ],
    },
  },
  vite: {
    // vitepress 1.x 内置 vite 5，默认 legacy sass API，sass 2.x 已移除
    css: {
      preprocessorOptions: {
        scss: { api: 'modern-compiler' },
      },
    },
    resolve: {
      alias: [
        {
          find: /^rsh-ui$/,
          replacement: path.resolve(pkgRoot, 'rsh-ui/index.ts'),
        },
      ],
    },
  },
})
