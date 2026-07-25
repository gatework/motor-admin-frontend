import { defineStore } from 'pinia'

import {
  login as loginApi,
  logout as logoutApi,
  refreshToken,
  switchRole as switchRoleApi,
  verifyLoginMfa
} from '@/api/auth'

const TOKEN_KEY = 'motor_admin_access_token'
export const useAuthStore = defineStore('auth', {
  state: () => ({
    accessToken: localStorage.getItem(TOKEN_KEY) || ''
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.accessToken)
  },
  actions: {
    async login(payload) {
      const result = await loginApi(payload)
      if (result.credentials?.accessToken) this.setAccessToken(result.credentials.accessToken)
      return result
    },
    async verifyMfa(payload) {
      const result = await verifyLoginMfa(payload)
      this.setAccessToken(result.credentials.accessToken)
      return result
    },
    async logout() {
      return logoutApi()
    },
    async refreshAccessToken(options = {}) {
      const result = await refreshToken({ skipAuthorization: true, ...options })
      this.setAccessToken(result.accessToken)
      return result.accessToken
    },
    async refreshAccessTokenWithoutAuthorization() {
      return this.refreshAccessToken()
    },
    async switchRole(roleId) {
      const result = await switchRoleApi(roleId)
      this.setAccessToken(result.credentials.accessToken)
      return result
    },
    setAccessToken(token) {
      this.accessToken = token || ''
      if (this.accessToken) {
        localStorage.setItem(TOKEN_KEY, this.accessToken)
      } else {
        localStorage.removeItem(TOKEN_KEY)
      }
    },
    clearAuth() {
      this.accessToken = ''
      localStorage.removeItem(TOKEN_KEY)
    }
  }
})
