export function readJsonStorage(storage, key, fallback = null) {
  try {
    const raw = storage?.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeJsonStorage(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be unavailable in private mode or tests.
  }
}

export function removeStorage(storage, key) {
  try {
    storage?.removeItem(key)
  } catch {
    // Storage can be unavailable in private mode or tests.
  }
}
