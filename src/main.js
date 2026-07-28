import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import 'nprogress/nprogress.css'

import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import { refreshSession } from './api/auth'
import i18n from './i18n'
import router from './router'
import { endSession } from './services/session'
import { configureSessionTimeout, observeAccessToken } from './services/sessionTimeout'
import { useAuthStore } from './stores/auth'
import './styles/index.css'

const app = createApp(App)
const pinia = createPinia()

Object.entries(ElementPlusIconsVue).forEach(([key, component]) => {
  app.component(key, component)
})

app.use(pinia)

configureSessionTimeout({
  refresh: refreshSession,
  expire: () => {
    const redirect = `${window.location.pathname}${window.location.search}${window.location.hash}`
    endSession()
    if (window.location.pathname !== '/login') {
      window.location.assign(
        `/login?reason=session_expired&redirect=${encodeURIComponent(redirect)}`
      )
    }
  }
})
observeAccessToken(useAuthStore(pinia).accessToken)

app.use(router)
app.use(i18n)
app.use(ElementPlus)
app.mount('#app')
