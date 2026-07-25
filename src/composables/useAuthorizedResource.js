import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'

import { useOperationAccess } from '@/composables/useOperationAccess'

function initialValue(value) {
  return typeof value === 'function' ? value() : structuredClone(value ?? null)
}

export function useAuthorizedResource(options) {
  const operationAccess = useOperationAccess(options.pageKey)
  const data = shallowRef(initialValue(options.initialValue))
  const loading = ref(false)
  const error = shallowRef(null)
  const authorized = computed(() => operationAccess.can(options.operation, options.pageKey))
  let controller = null
  let sequence = 0

  function cancel() {
    sequence += 1
    controller?.abort()
    controller = null
    loading.value = false
  }

  function reset() {
    cancel()
    data.value = initialValue(options.initialValue)
    error.value = null
  }

  async function load(...args) {
    if (!authorized.value) {
      reset()
      options.onDenied?.()
      return data.value
    }

    cancel()
    const current = sequence
    controller = new AbortController()
    const { signal } = controller
    loading.value = true
    error.value = null
    try {
      const result = await options.load(...args, { signal })
      if (signal.aborted || current !== sequence) return data.value
      data.value = result
      return result
    } catch (loadError) {
      if (signal.aborted || loadError?.code === 'ERR_CANCELED') return data.value
      if (current === sequence) error.value = loadError
      throw loadError
    } finally {
      if (current === sequence) loading.value = false
    }
  }

  watch(authorized, (allowed) => {
    if (!allowed) reset()
  })
  onScopeDispose(cancel)

  return { data, loading, error, authorized, load, reload: load, cancel, reset }
}
