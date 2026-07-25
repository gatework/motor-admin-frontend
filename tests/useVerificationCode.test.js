import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useVerificationCode } from '@/composables/useVerificationCode'

function mountHarness(sendApi, options) {
  let code
  const wrapper = mount(
    defineComponent({
      setup() {
        code = useVerificationCode(sendApi, options)
        return () => h('div')
      }
    })
  )
  return { wrapper, code }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useVerificationCode', () => {
  it('starts countdown after a successful send', async () => {
    const sendApi = vi
      .fn()
      .mockResolvedValue({ resendInterval: 2, verificationToken: 'opaque-token' })
    const { code, wrapper } = mountHarness(sendApi)

    await code.send({ purpose: 'change_email' })

    expect(sendApi).toHaveBeenCalledWith({ purpose: 'change_email' })
    expect(code.disabled.value).toBe(true)
    expect(code.verificationToken.value).toBe('opaque-token')
    expect(code.buttonText.value).toBe('2s 后重发')

    vi.advanceTimersByTime(1000)
    expect(code.buttonText.value).toBe('1s 后重发')

    vi.advanceTimersByTime(1000)
    expect(code.disabled.value).toBe(false)
    expect(code.buttonText.value).toBe('发送验证码')
    code.clearVerification()
    expect(code.verificationToken.value).toBe('')
    wrapper.unmount()
  })

  it('ignores duplicate sends while countdown is active', async () => {
    const sendApi = vi.fn().mockResolvedValue({ resendInterval: 60 })
    const { code, wrapper } = mountHarness(sendApi)

    await code.send()
    await code.send()

    expect(sendApi).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
