import { defineStore } from 'pinia'

import {
  listNotifications,
  readAllNotifications,
  readNotification,
  unreadNotificationCount
} from '@/api/account'

let pollingTimer = null
let pollingRefresh = null

export const useNotificationsStore = defineStore('notifications', {
  state: () => ({
    items: [],
    unreadCount: 0,
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    error: null,
    loaded: false
  }),
  actions: {
    async load(params = {}, { silent = false } = {}) {
      if (!silent) this.loading = true
      this.error = null
      try {
        const result = await listNotifications({
          page: params.page || this.page,
          pageSize: params.pageSize || this.pageSize,
          category: params.category || undefined,
          unread: params.unread || undefined
        })
        this.items = result?.items || []
        this.unreadCount = result?.unreadCount || 0
        this.page = Number(result?.page || params.page || 1)
        this.pageSize = Number(result?.pageSize || params.pageSize || this.pageSize)
        this.total = Number(result?.total || 0)
        this.loaded = true
        return result
      } catch (error) {
        this.error = error
        throw error
      } finally {
        if (!silent) this.loading = false
      }
    },
    async loadUnreadCount() {
      const result = await unreadNotificationCount()
      this.unreadCount = Number(result?.unreadCount || 0)
      return this.unreadCount
    },
    async markRead(item) {
      const updated = await readNotification(item.id)
      const index = this.items.findIndex((entry) => entry.id === item.id)
      if (index >= 0) this.items.splice(index, 1, updated)
      if (item.unread) this.unreadCount = Math.max(0, this.unreadCount - 1)
      return updated
    },
    async markAllRead() {
      const result = await readAllNotifications()
      this.unreadCount = result?.unreadCount || 0
      this.items = this.items.map((item) => ({
        ...item,
        unread: false,
        readAt: item.readAt || new Date().toISOString()
      }))
    },
    startPolling() {
      if (pollingTimer) return
      const refresh = () => {
        if (document.visibilityState === 'visible') this.loadUnreadCount().catch(() => {})
      }
      pollingTimer = window.setInterval(refresh, 60_000)
      window.addEventListener('focus', refresh)
      document.addEventListener('visibilitychange', refresh)
      pollingRefresh = refresh
    },
    stopPolling() {
      window.clearInterval(pollingTimer)
      pollingTimer = null
      if (pollingRefresh) {
        window.removeEventListener('focus', pollingRefresh)
        document.removeEventListener('visibilitychange', pollingRefresh)
      }
      pollingRefresh = null
    },
    clear() {
      this.stopPolling()
      this.items = []
      this.unreadCount = 0
      this.page = 1
      this.pageSize = 20
      this.total = 0
      this.loading = false
      this.error = null
      this.loaded = false
    }
  }
})
