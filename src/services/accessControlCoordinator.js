export function responseAccessRevision(response) {
  const value = response?.headers?.['x-access-control-revision']
  if (value === undefined || value === null || value === '') return null
  const revision = Number(value)
  return Number.isFinite(revision) && revision >= 0 ? revision : null
}

let adapter = null
let pendingRevision = 0
let refreshPromise = null

export function configureAccessControlCoordinator(nextAdapter) {
  adapter = nextAdapter
}

async function drainRefreshQueue(force) {
  if (!adapter?.refresh || !adapter.isReady?.()) return null
  const current = Number(adapter.currentRevision?.() || 0)
  if (!force && pendingRevision <= current) return null

  refreshPromise ||= Promise.resolve()
    .then(async () => {
      let result = null
      do {
        pendingRevision = 0
        result = await adapter.refresh()
      } while (pendingRevision > Number(adapter.currentRevision?.() || 0))
      return result
    })
    .finally(() => {
      refreshPromise = null
    })
  return refreshPromise
}

export const accessControlCoordinator = {
  async observe(response, { force = false } = {}) {
    const revision = responseAccessRevision(response)
    if (revision !== null) pendingRevision = Math.max(pendingRevision, revision)
    if (!force && revision === null) return null
    return drainRefreshQueue(force)
  },
  redirectToLogin() {
    return adapter?.redirectToLogin?.()
  },
  afterTokenSwitch(result, options = {}) {
    return adapter?.afterTokenSwitch?.(result, options)
  },
  endSession(target = '/login') {
    return adapter?.endSession?.(target)
  },
  reset() {
    pendingRevision = 0
    refreshPromise = null
  }
}
