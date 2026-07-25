import { computed, unref } from 'vue'
import { useRoute } from 'vue-router'

import { useAccessStore } from '@/stores/access'

export function capabilityKey(pageKey, operation) {
  const normalizedPage = String(unref(pageKey) || '').trim()
  const normalizedOperation = String(unref(operation) || '').trim()
  if (!normalizedPage || !normalizedOperation) return ''
  if (normalizedOperation.startsWith(`${normalizedPage}:`)) return normalizedOperation
  return `${normalizedPage}:${normalizedOperation}`
}

function valueOf(value, row) {
  return typeof value === 'function' ? value(row) : unref(value)
}

export function operationPolicy(row, capability, operation) {
  const policies = row?.operationPolicies || {}
  const policy = policies[capability] || policies[operation]
  if (!policy) return { allowed: true, reason: '' }
  return {
    allowed: policy.allowed !== false,
    reason: policy.reason || ''
  }
}

export function useOperationAccess(defaultPageKey = '') {
  const route = useRoute()
  const access = useAccessStore()
  const pageKey = computed(() => unref(defaultPageKey) || route?.meta?.pageKey || '')

  function key(operation, targetPageKey = pageKey.value) {
    return capabilityKey(targetPageKey, operation)
  }

  function can(operation, targetPageKey = pageKey.value) {
    return access.hasCapability(key(operation, targetPageKey))
  }

  function canAny(operations, targetPageKey = pageKey.value) {
    return (operations || []).some((operation) => can(operation, targetPageKey))
  }

  function resolve(options = {}) {
    const row = options.row
    const operation = valueOf(options.operation, row)
    const targetPageKey = valueOf(options.pageKey, row) || pageKey.value
    const capability = key(operation, targetPageKey)
    const requestedVisible = valueOf(options.visible ?? true, row) !== false
    if (!requestedVisible || !access.hasCapability(capability)) {
      return { visible: false, disabled: true, reason: '', capability }
    }

    const policy = operationPolicy(row, capability, operation)
    const requestedDisabled = Boolean(valueOf(options.disabled, row))
    return {
      visible: true,
      disabled: !policy.allowed || requestedDisabled,
      reason:
        policy.reason || (requestedDisabled ? valueOf(options.disabledReason, row) || '' : ''),
      capability
    }
  }

  return { pageKey, key, can, canAny, resolve }
}
