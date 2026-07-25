import { describe, expect, it } from 'vitest'

import { rowActionPolicy } from '@/utils/accessControl'

describe('row action policy', () => {
  it('uses action keys directly and defaults to allowed', () => {
    const row = {
      actionPolicies: {
        destroy: { allowed: false, reason: '存在关联数据' }
      }
    }

    expect(rowActionPolicy(row, 'update')).toEqual({ allowed: true, reason: '' })
    expect(rowActionPolicy(row, 'destroy')).toEqual({
      allowed: false,
      reason: '存在关联数据'
    })
  })
})
