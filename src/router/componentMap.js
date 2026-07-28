const viewModules = import.meta.glob('../views/**/index.vue')

function componentKey(path) {
  return path.replace('../views/', '').replace(/\.vue$/, '')
}

export const componentMap = Object.fromEntries(
  Object.entries(viewModules).map(([path, loader]) => [componentKey(path), loader])
)
