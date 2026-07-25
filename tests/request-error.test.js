import { describe, expect, it } from 'vitest'

import { apiErrorMetadata, errorMessage, retryAfterSeconds } from '@/utils/request'

describe('request error helpers', () => {
  it('normalizes backend errors with trace and retry metadata', () => {
    const error = {
      response: {
        data: {
          code: 10006,
          message: '请求过于频繁',
          traceId: 'trace-rate-limit',
          data: { errors: { base: ['limited'] } }
        },
        headers: { 'retry-after': '12' }
      }
    }

    expect(apiErrorMetadata(error)).toEqual({
      code: 10006,
      message: '请求过于频繁',
      traceId: 'trace-rate-limit',
      errors: { base: ['limited'] },
      retryAfter: 12
    })
    expect(errorMessage(error.response.data, '请求失败', 12)).toBe(
      '请求过于频繁，请在 12 秒后重试（traceId: trace-rate-limit）'
    )
  })

  it('ignores invalid retry headers', () => {
    expect(retryAfterSeconds({ headers: { 'retry-after': 'later' } })).toBeNull()
    expect(retryAfterSeconds({ headers: {} })).toBeNull()
  })
})
