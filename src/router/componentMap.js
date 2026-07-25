const viewModules = import.meta.glob('../views/**/index.vue')

function componentKey(path) {
  return path.replace('../views/', '').replace(/\.vue$/, '')
}

export const componentMap = Object.fromEntries(
  Object.entries(viewModules).map(([path, loader]) => [componentKey(path), loader])
)

export const componentNameMap = Object.fromEntries(
  Object.keys(componentMap).map((key) => [
    key,
    `${key
      .replace(/\/index$/, '')
      .split(/[/-]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('')}Page`
  ])
)

export const knownPagePaths = new Set(
  Object.keys(componentMap).map((key) => `/${key.replace(/\/index$/, '')}`)
)
