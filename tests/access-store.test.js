import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useAccessStore } from '@/stores/access'

describe('authorization context store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('projects navigation, capabilities, home path and revision from the server context', () => {
    const access = useAccessStore()
    access.applyContext({
      identity: { homePath: '/system/users' },
      authorization: {
        menus: [
          {
            key: 'system',
            children: [{ key: 'system.user', children: [] }]
          }
        ],
        capabilities: ['system.user.view', 'system.user.create'],
        revision: 123
      }
    })

    expect(access.ready).toBe(true)
    expect(access.homePath).toBe('/system/users')
    expect(access.revision).toBe('123')
    expect(access.hasNavigation('system.user')).toBe(true)
    expect(access.hasCapability('system.user.create')).toBe(true)
    expect(access.hasCapability('system.role.create')).toBe(false)
  })

  it('clears all projected authorization state on session end', () => {
    const access = useAccessStore()
    access.applyContext({
      identity: { homePath: '/dashboard' },
      authorization: { menus: [{ key: 'dashboard' }], capabilities: ['dashboard.view'] }
    })

    access.clear()

    expect(access.ready).toBe(false)
    expect(access.menus).toEqual([])
    expect(access.capabilities).toEqual([])
    expect(access.homePath).toBe('/403')
  })
})
