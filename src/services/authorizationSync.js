let adapter = null
let refreshPromise = null
let pendingRevision = ''

export function configureAuthorizationSync(nextAdapter) {
  adapter = nextAdapter || null
}

export function observeAuthorizationRevision(value) {
  const revision = String(value ?? '')
  if (!revision || !adapter || revision === String(adapter.currentRevision?.() ?? '')) return

  pendingRevision = revision
  if (refreshPromise) return

  refreshPromise = Promise.resolve()
    .then(() => adapter.refresh?.())
    .then(() => adapter.onRefreshed?.())
    .catch((error) => {
      console.error('[authorization] context refresh failed', error)
    })
    .finally(() => {
      refreshPromise = null
      if (pendingRevision && pendingRevision !== String(adapter?.currentRevision?.() ?? '')) {
        const revisionToRetry = pendingRevision
        pendingRevision = ''
        observeAuthorizationRevision(revisionToRetry)
      } else {
        pendingRevision = ''
      }
    })
}

export function resetAuthorizationSync() {
  adapter = null
  refreshPromise = null
  pendingRevision = ''
}
