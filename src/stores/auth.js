import { defineStore } from 'pinia'

import { login as loginApi, logout as logoutApi } from '@/api/auth'
import { observeAccessToken } from '@/services/sessionTimeout'

const TOKEN_KEY = 'motor_admin_access_token'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    accessToken: localStorage.getItem(TOKEN_KEY) || ''
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.accessToken)
  },
  actions: {
    login(payload) {
      return loginApi(payload)
    },
    async logout() {
      try {
        return await logoutApi()
      } finally {
        this.clearAuth()
      }
    },
    setAccessToken(token) {
      this.accessToken = token || ''
      if (this.accessToken) localStorage.setItem(TOKEN_KEY, this.accessToken)
      else localStorage.removeItem(TOKEN_KEY)
      observeAccessToken(this.accessToken)
    },
    clearAuth() {
      this.setAccessToken('')
    }
  }
})
