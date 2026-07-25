import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useTabsStore } from '@/stores/tabs'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  setActivePinia(createPinia())
})

describe('tabs store session home', () => {
  it('uses the role-aware home path when a session is reset', () => {
    const tabs = useTabsStore()

    tabs.clear('/system/user')

    expect(tabs.tabs).toEqual([])
    expect(tabs.homePath).toBe('/system/user')
    expect(tabs.activePath).toBe('/system/user')
  })

  it('returns to the session home path when all unpinned tabs are closed', () => {
    const tabs = useTabsStore()
    tabs.clear('/system/user')
    tabs.addTab({
      path: '/system/role',
      fullPath: '/system/role',
      name: 'SystemRolePage',
      meta: { title: '角色管理' }
    })

    tabs.closeAll()

    expect(tabs.tabs).toEqual([])
    expect(tabs.activePath).toBe('/system/user')
  })

  it('keeps accessible affix tabs without forcing dashboard', () => {
    const tabs = useTabsStore()
    tabs.clear('/system/user')
    tabs.addTab({
      path: '/system/user',
      fullPath: '/system/user',
      name: 'SystemUserPage',
      meta: { title: '用户管理', affixTab: true, keepAlive: true }
    })

    tabs.closeAll()

    expect(tabs.tabs).toHaveLength(1)
    expect(tabs.tabs[0].fullPath).toBe('/system/user')
    expect(tabs.activePath).toBe('/system/user')
  })
})
