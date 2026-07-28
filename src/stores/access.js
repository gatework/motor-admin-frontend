import { defineStore } from 'pinia'

function navigationKeys(nodes = []) {
  return nodes.flatMap((node) => [node.key, ...navigationKeys(node.children || [])]).filter(Boolean)
}

export const useAccessStore = defineStore('access', {
  state: () => ({
    menus: [],
    capabilities: [],
    revision: '',
    homePath: '/403',
    ready: false
  }),
  getters: {
    capabilitySet: (state) => new Set(state.capabilities),
    navigationKeySet: (state) => new Set(navigationKeys(state.menus))
  },
  actions: {
    applyContext(context = {}) {
      const authorization = context.authorization || {}
      this.menus = Array.isArray(authorization.menus) ? authorization.menus : []
      this.capabilities = Array.isArray(authorization.capabilities)
        ? [...new Set(authorization.capabilities)]
        : []
      this.revision = String(authorization.revision ?? '')
      this.homePath = context.identity?.homePath || '/403'
      this.ready = true
    },
    hasCapability(capability) {
      return Boolean(capability) && this.capabilitySet.has(capability)
    },
    hasNavigation(pageKey) {
      return Boolean(pageKey) && this.navigationKeySet.has(pageKey)
    },
    clear() {
      this.menus = []
      this.capabilities = []
      this.revision = ''
      this.homePath = '/403'
      this.ready = false
    }
  }
})
