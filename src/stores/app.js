import { defineStore } from 'pinia'

const SIDEBAR_KEY = 'motor-admin-sidebar-collapsed'

function initialCollapsed() {
  return localStorage.getItem(SIDEBAR_KEY) === 'true'
}

export const useAppStore = defineStore('app', {
  state: () => ({
    sidebarCollapsed: initialCollapsed(),
    mobileSidebarOpen: false,
    device: 'desktop',
    loading: false,
    contentFullscreen: false
  }),
  getters: {
    isMobile: (state) => state.device === 'mobile'
  },
  actions: {
    toggleSidebar() {
      if (this.isMobile) {
        this.mobileSidebarOpen = !this.mobileSidebarOpen
        return
      }
      this.sidebarCollapsed = !this.sidebarCollapsed
      this.persistSidebar()
    },
    collapseSidebar(value = true) {
      if (this.isMobile) {
        this.mobileSidebarOpen = !value
        return
      }
      this.sidebarCollapsed = value
      this.persistSidebar()
    },
    setDevice(width) {
      if (width < 768) {
        this.device = 'mobile'
      } else if (width < 1200) {
        this.device = 'tablet'
      } else {
        this.device = 'desktop'
      }
      if (this.device !== 'mobile') this.mobileSidebarOpen = false
    },
    setLoading(value) {
      this.loading = value
    },
    toggleContentFullscreen(value = !this.contentFullscreen) {
      this.contentFullscreen = value
    },
    exitContentFullscreen() {
      this.contentFullscreen = false
    },
    persistSidebar() {
      localStorage.setItem(SIDEBAR_KEY, String(this.sidebarCollapsed))
    }
  }
})
