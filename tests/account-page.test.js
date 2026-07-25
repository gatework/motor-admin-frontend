import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getAccount } from '@/api/account'
import AccountPage from '@/views/account/index.vue'

const route = { params: { section: 'profile' } }
const router = { push: vi.fn(), replace: vi.fn() }

vi.mock('vue-router', () => ({
  onBeforeRouteLeave: vi.fn(),
  onBeforeRouteUpdate: vi.fn(),
  useRoute: () => route,
  useRouter: () => router
}))
vi.mock('@/composables/useSessionTransition', () => ({
  useSessionTransition: () => ({ afterTokenSwitch: vi.fn() })
}))
vi.mock('@/api/account', async (importOriginal) => ({
  ...(await importOriginal()),
  getAccount: vi.fn()
}))

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  route.params.section = 'profile'
})

function mountPage() {
  return shallowMount(AccountPage, {
    global: {
      stubs: {
        PageContainer: {
          props: ['description'],
          template: '<main data-test="page" :data-description="description"><slot /></main>'
        },
        AccountSidebar: {
          props: ['sections'],
          template:
            '<nav data-test="sidebar" :data-section-count="sections.length" :data-section-keys="sections.map((item) => item.key).join(\',\')" />'
        }
      }
    }
  })
}

describe('AccountPage sections', () => {
  it('renders the complete account navigation for a normal session', async () => {
    getAccount.mockResolvedValue({ id: 1, username: 'admin' })
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('[data-test="sidebar"]').attributes('data-section-count')).toBe('7')
    expect(wrapper.get('[data-test="page"]').attributes('data-description')).toBe('个人资料')
  })

  it('keeps only the profile section while impersonating', async () => {
    getAccount.mockResolvedValue({ id: 2, username: 'member', impersonation: { actorId: 1 } })
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('[data-test="sidebar"]').attributes('data-section-keys')).toBe('profile')
  })
})
