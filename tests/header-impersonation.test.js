import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import HeaderBar from '@/layouts/components/HeaderBar.vue'
import { useNotificationsStore } from '@/stores/notifications'
import { useUserStore } from '@/stores/user'

const router = { push: vi.fn(), replace: vi.fn() }

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/dashboard', fullPath: '/dashboard', meta: {} }),
  useRouter: () => router
}))
vi.mock('@/composables/useSessionTransition', () => ({
  useSessionTransition: () => ({ afterTokenSwitch: vi.fn(), endSession: vi.fn() })
}))
vi.mock('@/api/system/users', () => ({ stopImpersonation: vi.fn() }))
vi.mock('@/api/account', () => ({
  listNotifications: vi.fn(),
  readAllNotifications: vi.fn(),
  readNotification: vi.fn(),
  unreadNotificationCount: vi.fn(),
  updateAccount: vi.fn()
}))

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('HeaderBar impersonation boundaries', () => {
  it('does not poll private notifications while impersonating and resumes afterwards', async () => {
    const user = useUserStore()
    const notifications = useNotificationsStore()
    const loadUnreadCount = vi.spyOn(notifications, 'loadUnreadCount').mockResolvedValue(0)
    const startPolling = vi.spyOn(notifications, 'startPolling').mockImplementation(() => {})
    const clear = vi.spyOn(notifications, 'clear').mockImplementation(() => {})
    user.setProfile({ id: 2, impersonation: { actorId: 1 } })

    const wrapper = shallowMount(HeaderBar, { props: { menus: [] } })
    expect(loadUnreadCount).not.toHaveBeenCalled()
    expect(startPolling).not.toHaveBeenCalled()
    expect(wrapper.find('el-popover-stub').exists()).toBe(false)

    user.setProfile({ id: 1 })
    await nextTick()
    expect(loadUnreadCount).toHaveBeenCalledTimes(1)
    expect(startPolling).toHaveBeenCalledTimes(1)

    user.setProfile({ id: 2, impersonation: { actorId: 1 } })
    await nextTick()
    expect(clear).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })
})
