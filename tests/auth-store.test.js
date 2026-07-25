import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { refreshToken } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/api/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  refreshToken: vi.fn(),
  switchRole: vi.fn()
}))

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  refreshToken.mockReset()
})

describe('auth store', () => {
  it('refreshes access tokens through the cookie path without authorization', async () => {
    refreshToken.mockResolvedValue({ accessToken: 'next-token' })
    const auth = useAuthStore()
    auth.setAccessToken('old-token')

    await auth.refreshAccessToken()

    expect(refreshToken).toHaveBeenCalledWith({ skipAuthorization: true })
    expect(auth.accessToken).toBe('next-token')
    expect(localStorage.getItem('motor_admin_access_token')).toBe('next-token')
  })
})
