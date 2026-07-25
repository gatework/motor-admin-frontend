import { computed, onBeforeUnmount, ref } from 'vue'

export function useVerificationCode(sendApi, options = {}) {
  const { defaultInterval = 60, successMessage = '', onSuccess = null, onError = null } = options

  const loading = ref(false)
  const countdown = ref(0)
  const verificationToken = ref('')
  let timer = null

  const disabled = computed(() => loading.value || countdown.value > 0)
  const buttonText = computed(() =>
    countdown.value > 0 ? `${countdown.value}s 后重发` : '发送验证码'
  )

  function clearTimer() {
    if (timer) window.clearInterval(timer)
    timer = null
  }

  function startCountdown(seconds = defaultInterval) {
    clearTimer()
    countdown.value = Number(seconds) || defaultInterval
    timer = window.setInterval(() => {
      countdown.value -= 1
      if (countdown.value <= 0) {
        countdown.value = 0
        clearTimer()
      }
    }, 1000)
  }

  async function send(payload) {
    if (disabled.value) return null
    loading.value = true
    try {
      const result = await sendApi(payload)
      verificationToken.value = result?.verificationToken || ''
      startCountdown(result?.resendInterval || defaultInterval)
      await onSuccess?.(result, successMessage)
      return result
    } catch (error) {
      await onError?.(error)
      throw error
    } finally {
      loading.value = false
    }
  }

  onBeforeUnmount(clearTimer)

  function clearVerification() {
    verificationToken.value = ''
    clearTimer()
    countdown.value = 0
  }

  return {
    loading,
    countdown,
    disabled,
    buttonText,
    verificationToken,
    send,
    startCountdown,
    clearTimer,
    clearVerification
  }
}
