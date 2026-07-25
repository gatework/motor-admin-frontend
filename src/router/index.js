import NProgress from 'nprogress'
import { createRouter, createWebHistory } from 'vue-router'

import { appSettings } from '@/settings'
import { getBootstrapStatus } from '@/api/bootstrap'
import { configureAccessControlCoordinator } from '@/services/accessControlCoordinator'
import { useAccessStore } from '@/stores/access'
import { useAuthStore } from '@/stores/auth'
import { useNotificationsStore } from '@/stores/notifications'
import { useSettingsStore } from '@/stores/settings'
import { useTabsStore } from '@/stores/tabs'
import { useUserStore } from '@/stores/user'
import { knownPagePaths } from '@/router/componentMap'

import { notFoundRoute, publicPaths, staticRoutes } from './routes'

NProgress.configure({ showSpinner: false })

const router = createRouter({
  history: createWebHistory(),
  routes: staticRoutes,
  scrollBehavior() {
    return { top: 0 }
  }
})

let notFoundReady = false

export function routeRedirect(redirect, fallback = '/dashboard') {
  if (!redirect || typeof redirect !== 'string') return fallback
  if (!redirect.startsWith('/') || redirect.startsWith('//')) return fallback
  if (
    ['/login', '/register', '/forgot-password', '/reset-password', '/invite'].some((path) =>
      redirect.startsWith(path)
    )
  )
    return fallback
  return redirect
}

function addNotFoundRoute() {
  if (notFoundReady) return
  router.addRoute(notFoundRoute)
  notFoundReady = true
}

export function removeNotFoundRoute() {
  if (!notFoundReady) return
  if (router.hasRoute(notFoundRoute.name)) router.removeRoute(notFoundRoute.name)
  notFoundReady = false
}

export function removeSessionRoutes() {
  const access = useAccessStore()
  access.dynamicRouteNames.forEach((name) => {
    if (router.hasRoute(name)) router.removeRoute(name)
  })
  removeNotFoundRoute()
}

export function registerSessionRoutes(routes = useAccessStore().generateRoutes()) {
  const access = useAccessStore()
  removeNotFoundRoute()
  routes.forEach((route) => {
    if (!router.hasRoute(route.name)) router.addRoute('Root', route)
  })
  access.setDynamicRoutes(routes)
  addNotFoundRoute()
  return routes
}

function validateRoutePlan(routes) {
  const names = new Set()
  const paths = new Set()
  routes.forEach((route) => {
    if (!route.name || names.has(route.name)) throw new TypeError(`Duplicate route name: ${route.name}`)
    if (!route.path || paths.has(route.path)) throw new TypeError(`Duplicate route path: ${route.path}`)
    names.add(route.name)
    paths.add(route.path)
  })
  return routes
}

function replaceSessionRoutes(routes) {
  const access = useAccessStore()
  const previousRoutes = validateRoutePlan(access.generateRoutes())
  const nextRoutes = validateRoutePlan(routes)
  removeSessionRoutes()
  try {
    registerSessionRoutes(nextRoutes)
  } catch (error) {
    removeSessionRoutes()
    registerSessionRoutes(previousRoutes)
    throw error
  }
}

export async function initializeSessionRoutes() {
  const access = useAccessStore()
  const user = useUserStore()

  if (access.routesLoaded) return user.profile

  const context = await access.fetchContext()
  const routes = validateRoutePlan(access.generateRoutes(context?.authorization?.menus || []))
  registerSessionRoutes(routes)
  access.applyContext(context)
  const currentProfile = context?.identity || user.profile
  useTabsStore().setSessionHome(currentProfile?.homePath || '/dashboard')
  return currentProfile
}

export async function refreshSessionRoutes() {
  const access = useAccessStore()
  const context = await access.fetchContext({ force: true })
  const routes = validateRoutePlan(access.generateRoutes(context?.authorization?.menus || []))
  replaceSessionRoutes(routes)
  access.applyContext(context)
  const tabs = useTabsStore()
  tabs.setSessionHome(context?.identity?.homePath || '/dashboard')
  tabs.retainValid((tab) => isKnownRoutePath(tab.path))
  const current = router.currentRoute.value
  if (!isKnownRoutePath(current.path)) {
    const target = resolveSessionTarget(context?.identity?.homePath, firstAccessiblePath(access.menus))
    await router.replace(target)
  }
  return context
}

function firstAccessiblePath(nodes = []) {
  for (const node of nodes) {
    if (node.type === 'page' && node.path) return node.path
    const childPath = firstAccessiblePath(node.children || [])
    if (childPath) return childPath
  }
  return '/403'
}

export function isKnownRoutePath(path) {
  if (!path || typeof path !== 'string') return false
  const resolved = router.resolve(path)
  return resolved.matched.some((record) => record.name !== notFoundRoute.name)
}

export function isRegisteredPagePath(path) {
  if (!path || typeof path !== 'string') return false
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/$/, '') || '/'
  return knownPagePaths.has(pathname) || pathname.startsWith('/account/')
}

export function resolveSessionTarget(redirect, fallback = '/dashboard') {
  const target = routeRedirect(redirect, fallback)
  if (isKnownRoutePath(target)) return target
  if (isKnownRoutePath(fallback)) return fallback
  return '/403'
}

async function ensureDynamicRoutes(to) {
  if (useAccessStore().routesLoaded) return true

  try {
    await initializeSessionRoutes()
    return { path: to.path, query: to.query, hash: to.hash, replace: true }
  } catch (error) {
    console.error('[router] dynamic route loading failed', error)
    useAuthStore().clearAuth()
    useUserStore().clear()
    removeSessionRoutes()
    useAccessStore().clear()
    return {
      path: '/login',
      query: { redirect: routeRedirect(to.fullPath) },
      replace: true
    }
  }
}

router.beforeEach(async (to) => {
  if (useSettingsStore().showProgress) NProgress.start()
  if (to.path !== '/setup') {
    try {
      const bootstrap = await getBootstrapStatus()
      if (bootstrap?.state && bootstrap.state !== 'ready') {
        return { path: '/setup', replace: true }
      }
    } catch {
      // Let the normal API flow surface transient backend failures.
    }
  }
  const auth = useAuthStore()

  if (to.meta?.public || publicPaths.includes(to.path)) {
    if (auth.isLoggedIn && to.path === '/login') {
      try {
        const profile = await initializeSessionRoutes()
        const target = resolveSessionTarget(to.query.redirect, profile?.homePath || '/dashboard')
        useTabsStore().setSessionHome(target)
        return target
      } catch {
        auth.clearAuth()
        useUserStore().clear()
        removeSessionRoutes()
        useAccessStore().clear()
        return true
      }
    }
    return true
  }

  if (!auth.isLoggedIn) {
    return {
      path: '/login',
      query: { redirect: routeRedirect(to.fullPath) }
    }
  }

  const routeResult = await ensureDynamicRoutes(to)
  if (routeResult !== true) return routeResult

  if (to.name === notFoundRoute.name && isRegisteredPagePath(to.path)) return '/403'

  return true
})

router.afterEach((to) => {
  const settings = useSettingsStore()
  useTabsStore().addTab(to)
  document.title =
    settings.dynamicTitle && to.meta?.title
      ? `${to.meta.title} - ${appSettings.appName}`
      : appSettings.appName
  NProgress.done()
})

router.onError(() => {
  NProgress.done()
})

function clearSessionState(profile = null) {
  removeSessionRoutes()
  useAccessStore().clear()
  useNotificationsStore().clear()
  useTabsStore().clear()
  useUserStore().setProfile(profile)
}

configureAccessControlCoordinator({
  isReady: () => useAccessStore().contextStatus === 'ready',
  currentRevision: () => useAccessStore().revision,
  refresh: refreshSessionRoutes,
  async redirectToLogin() {
    const current = router.currentRoute.value
    if (current.path === '/login') return
    await endSession({
      path: '/login',
      query: {
        redirect:
          current.fullPath && current.fullPath !== '/login' ? current.fullPath : '/dashboard'
      }
    })
  },
  async afterTokenSwitch(result, options = {}) {
    const auth = useAuthStore()
    const context = result?.context || null
    const token = result?.credentials?.accessToken || result?.accessToken
    if (token) auth.setAccessToken(token)
    clearSessionState(context?.identity || null)
    if (context) useAccessStore().applyContext(context)
    const profile = await initializeSessionRoutes()
    const target = resolveSessionTarget(options.redirect, profile?.homePath || '/dashboard')
    useTabsStore().setSessionHome(target)
    await router.replace(target)
  },
  endSession
})

async function endSession(target = '/login') {
  clearSessionState(null)
  useAuthStore().clearAuth()
  useUserStore().clear()
  await router.replace(target)
}

export default router
