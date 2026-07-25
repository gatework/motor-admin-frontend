const storage = () => {
  let items = new Map()
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
    clear: () => {
      items = new Map()
    }
  }
}

if (!globalThis.localStorage) {
  globalThis.localStorage = storage()
}

if (!globalThis.sessionStorage) {
  globalThis.sessionStorage = storage()
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    disconnect() {}
  }
}
