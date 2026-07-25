import { computed, onMounted, ref } from 'vue'

import { getSecurityPolicy } from '@/api/auth'

const defaultPolicy = {
  minLength: 8,
  requireLetter: true,
  requireNumber: true,
  requireLowercase: false,
  requireUppercase: false,
  requireSymbol: false
}

export function usePasswordPolicy() {
  const policy = ref({ ...defaultPolicy })

  async function loadPolicy() {
    try {
      const result = await getSecurityPolicy()
      policy.value = { ...defaultPolicy, ...(result?.password || {}) }
    } catch {
      policy.value = { ...defaultPolicy }
    }
  }

  function errorsFor(value) {
    const password = String(value || '')
    const rules = policy.value
    const errors = []
    if (password.length < rules.minLength) errors.push(`至少 ${rules.minLength} 位`)
    if (rules.requireLetter && !/[A-Za-z]/.test(password)) errors.push('包含字母')
    if (rules.requireNumber && !/\d/.test(password)) errors.push('包含数字')
    if (rules.requireLowercase && !/[a-z]/.test(password)) errors.push('包含小写字母')
    if (rules.requireUppercase && !/[A-Z]/.test(password)) errors.push('包含大写字母')
    if (rules.requireSymbol && !/[^A-Za-z0-9\s]/.test(password)) errors.push('包含符号')
    return errors
  }

  function validator(_rule, value, callback) {
    const errors = errorsFor(value)
    if (errors.length) callback(new Error(`密码需要${errors.join('、')}`))
    else callback()
  }

  const hint = computed(() => {
    const rules = policy.value
    return [
      `至少 ${rules.minLength} 位`,
      rules.requireLetter && '字母',
      rules.requireNumber && '数字',
      rules.requireLowercase && '小写字母',
      rules.requireUppercase && '大写字母',
      rules.requireSymbol && '符号'
    ]
      .filter(Boolean)
      .join('，')
  })

  onMounted(loadPolicy)

  return { policy, hint, validator, errorsFor, loadPolicy }
}
