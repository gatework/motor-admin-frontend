import { defineStore } from 'pinia'

import { getAuthContext } from '@/api/auth'
import { componentMap, componentNameMap } from '@/router/componentMap'
import { useSettingsStore } from '@/stores/settings'
import { useUserStore } from '@/stores/user'

let contextPromise = null
let contextEpoch = 0

function toComponentName(componentKey) {
  return (
    componentNameMap[componentKey] ||
    `${componentKey
      .split(/[/-]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('')}Page`
  )
}

export function buildAccessRoutes(nodes = [], routes = []) {
  nodes.forEach((node) => {
    if (node.type === 'page' && node.component) {
      const component = componentMap[node.component]
      if (!component) {
        throw new TypeError(
          `Unknown page component "${node.component}" for access-control node "${node.key}"`
        )
      }
      const name = toComponentName(node.component)
      routes.push({
        path: node.path,
        name,
        component,
        meta: {
          ...(node.meta || {}),
          pageKey: node.key,
          cacheName: name,
          transitionName: node.meta?.transitionName
        }
      })
    }

    if (node.type === 'iframe' && node.path) {
      const name = `ExternalIframe${node.key}`
      routes.push({
        path: `/external/iframe/${encodeURIComponent(node.key)}`,
        name,
        component: () => import('@/views/external/iframe.vue'),
        meta: {
          ...(node.meta || {}),
          pageKey: node.key,
          externalUrl: node.path,
          cacheName: name
        }
      })
    }

    if (node.children?.length) buildAccessRoutes(node.children, routes)
  })

  return routes
}

function capabilityIndex(capabilities = []) {
  return Object.fromEntries(
    capabilities.filter((key) => typeof key === 'string' && key.length).map((key) => [key, true])
  )
}

export const useAccessStore = defineStore('access', {
  state: () => ({
    menus: [],
    capabilities: [],
    capabilityIndex: {},
    revision: 0,
    credentialType: null,
    readOnly: false,
    contextStatus: 'idle',
    contextError: null,
    routesLoaded: false,
    dynamicRouteNames: []
  }),
  actions: {
    applyContext(context) {
      const identity = context?.identity || null
      const authorization = context?.authorization || {}
      const session = context?.session || {}
      const capabilities = [...new Set(authorization.capabilities || [])]

      useUserStore().setProfile(identity)
      this.menus = authorization.menus || []
      this.capabilities = capabilities
      this.capabilityIndex = capabilityIndex(capabilities)
      this.revision = Number(authorization.revision || 0)
      this.credentialType = session.credentialType || null
      this.readOnly = Boolean(session.readOnly)
      if (identity?.locale) useSettingsStore().setLocale(identity.locale)
      this.contextStatus = 'ready'
      this.contextError = null
      return context
    },
    hasCapability(capability) {
      return Boolean(capability && this.capabilityIndex[capability])
    },
    async fetchContext({ force = false } = {}) {
      if (!force && this.contextStatus === 'ready') {
        return {
          identity: useUserStore().profile,
          authorization: {
            menus: this.menus,
            capabilities: this.capabilities,
            revision: this.revision
          },
          session: {
            credentialType: this.credentialType,
            readOnly: this.readOnly
          }
        }
      }
      if (!force && contextPromise) return contextPromise

      if (force) contextEpoch += 1
      const epoch = contextEpoch
      this.contextStatus = 'loading'
      this.contextError = null
      contextPromise = getAuthContext()
        .then((context) => (epoch === contextEpoch ? context : null))
        .catch((error) => {
          if (epoch === contextEpoch) {
            this.contextStatus = 'error'
            this.contextError = error
          }
          throw error
        })
        .finally(() => {
          if (epoch === contextEpoch) contextPromise = null
        })
      return contextPromise
    },
    async loadContext(options = {}) {
      const context = await this.fetchContext(options)
      return context ? this.applyContext(context) : null
    },
    generateRoutes(menus = this.menus) {
      return buildAccessRoutes(menus)
    },
    setDynamicRoutes(routes) {
      this.dynamicRouteNames = routes.map((route) => route.name)
      this.routesLoaded = true
    },
    clear() {
      this.menus = []
      this.capabilities = []
      this.capabilityIndex = {}
      this.revision = 0
      this.credentialType = null
      this.readOnly = false
      this.contextStatus = 'idle'
      this.contextError = null
      this.routesLoaded = false
      this.dynamicRouteNames = []
      contextEpoch += 1
      contextPromise = null
    }
  }
})
