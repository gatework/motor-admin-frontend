import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { usePermissionStore } from '@/stores/permission'

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('backend-owned route actions', () => {
  it('keeps action keys mapped to the exact backend endpoint keys', () => {
    const permission = usePermissionStore()
    permission.applyContext({
      identity: { id: 1, username: 'admin' },
      authorization: {
        menus: [
          {
            key: 'system:user',
            type: 'page',
            path: '/system/user',
            component: 'system/user/index',
            actions: {
              roles: 'PUT /api/v1/system/users/:id/roles'
            }
          }
        ],
        revision: 1
      },
      session: { credentialType: 'session', readOnly: false }
    })

    expect(permission.menus[0].actions.roles).toBe('PUT /api/v1/system/users/:id/roles')
    expect(permission.menus[0].actions).not.toHaveProperty('destroy')
  })
})
