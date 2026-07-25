import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getAuthContext } from '@/api/auth'
import { usePermissionStore } from '@/stores/permission'
import { useUserStore } from '@/stores/user'

vi.mock('@/api/auth', () => ({ getAuthContext: vi.fn() }))

const context = {
  identity: { id: 1, username: 'admin', homePath: '/dashboard' },
  authorization: {
    menus: [
      {
        key: 'dashboard',
        type: 'page',
        path: '/dashboard',
        component: 'dashboard/index',
        actions: { summary: 'GET /api/v1/dashboard/summary' }
      }
    ],
    revision: 7
  },
  session: {
    credentialType: 'session',
    readOnly: false
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('atomic session context', () => {
  it('shares one cold-start request and applies the response atomically', async () => {
    getAuthContext.mockResolvedValue(context)
    const permission = usePermissionStore()

    const [first, second] = await Promise.all([permission.loadContext(), permission.loadContext()])

    expect(getAuthContext).toHaveBeenCalledTimes(1)
    expect(first).toEqual(second)
    expect(useUserStore().profile).toEqual(context.identity)
    expect(permission.menus).toEqual(context.authorization.menus)
    expect(permission.revision).toBe(7)
    expect(permission.credentialType).toBe('session')
    expect(permission.readOnly).toBe(false)
    expect(permission.contextStatus).toBe('ready')
  })

  it('ignores a response that completes after the session is cleared', async () => {
    let resolveRequest
    getAuthContext.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      })
    )
    const permission = usePermissionStore()
    const pending = permission.loadContext()

    permission.clear()
    useUserStore().clear()
    resolveRequest(context)
    await pending

    expect(useUserStore().profile).toBeNull()
    expect(permission.menus).toEqual([])
    expect(permission.contextStatus).toBe('idle')
  })

  it('keeps the newest forced refresh when an older request finishes last', async () => {
    const resolvers = []
    getAuthContext.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve)
        })
    )
    const permission = usePermissionStore()
    const olderRequest = permission.loadContext()
    const newerRequest = permission.loadContext({ force: true })
    const refreshedContext = {
      ...context,
      authorization: {
        ...context.authorization,
        menus: [],
        revision: 8
      },
      session: {
        credentialType: 'impersonation',
        readOnly: true
      }
    }

    resolvers[1](refreshedContext)
    await newerRequest
    resolvers[0](context)
    await olderRequest

    expect(permission.menus).toEqual([])
    expect(permission.revision).toBe(8)
    expect(permission.credentialType).toBe('impersonation')
    expect(permission.readOnly).toBe(true)
  })
})
