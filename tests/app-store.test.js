import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useAppStore } from '@/stores/app'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('app store sidebar state', () => {
  it('keeps desktop collapse preference separate from the mobile drawer', () => {
    const app = useAppStore()
    app.setDevice(390)
    app.toggleSidebar()

    expect(app.mobileSidebarOpen).toBe(true)
    expect(app.sidebarCollapsed).toBe(false)

    app.setDevice(1440)
    expect(app.mobileSidebarOpen).toBe(false)
    expect(app.sidebarCollapsed).toBe(false)

    app.toggleSidebar()
    expect(app.sidebarCollapsed).toBe(true)
  })
})
