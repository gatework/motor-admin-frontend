import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('/vue/') || id.includes('/vue-router/') || id.includes('/pinia/')) {
            return 'vendor-vue'
          }
          if (id.includes('/element-plus/') || id.includes('/@element-plus/')) {
            return 'vendor-element'
          }
          if (id.includes('/echarts/') || id.includes('/zrender/')) {
            return 'vendor-echarts'
          }
          if (id.includes('/axios/') || id.includes('/dayjs/') || id.includes('/nprogress/')) {
            return 'vendor-utils'
          }
          return undefined
        }
      }
    }
  }
})
