import { describe, expect, it } from 'vitest'

import { operationPolicy } from '@/composables/useOperationAccess'

describe('row action policy', () => {
  it('uses action keys directly and defaults to allowed', () => {
    const row = {
      actionPolicies: {
        'system.role.delete': { allowed: false, reason: '存在关联数据' }
      }
    }

    expect(operationPolicy(row, 'system.role.update')).toEqual({ allowed: true, reason: '' })
    expect(operationPolicy(row, 'system.role.delete')).toEqual({
      allowed: false,
      reason: '存在关联数据'
    })
  })
})
