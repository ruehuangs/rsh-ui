import { createApp } from 'vue'
import RshUI from 'rsh-ui'
import '@rsh-ui/theme-chalk/src/index.scss'
import './styles/font.scss'
import App from './src/App.vue'

createApp(App).use(RshUI).mount('#play')
