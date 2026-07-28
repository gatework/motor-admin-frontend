import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { login, logout } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/api/auth', () => ({ login: vi.fn(), logout: vi.fn() }))

describe('auth store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('delegates authentication to Devise endpoints and clears local JWT on logout', async () => {
    login.mockResolvedValue({ user: { id: 1 } })
    logout.mockResolvedValue(null)
    const auth = useAuthStore()

    await auth.login({ username: 'admin', password: 'secret' })
    auth.setAccessToken('jwt')
    await auth.logout()

    expect(login).toHaveBeenCalledOnce()
    expect(logout).toHaveBeenCalledOnce()
    expect(auth.accessToken).toBe('')
  })
})
