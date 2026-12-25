import DefaultTheme from 'vitepress/theme'
import RshUI from 'rsh-ui'
import '@rsh-ui/theme-chalk/src/index.scss'
import './style.css'

import type { Theme } from 'vitepress'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.use(RshUI)
  },
} satisfies Theme
