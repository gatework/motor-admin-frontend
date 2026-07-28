import NProgress from 'nprogress'
import { createRouter, createWebHistory } from 'vue-router'

import { configureAuthorizationSync } from '@/services/authorizationSync'
import { DEFAULT_HOME_PATH, endSession, initializeSession } from '@/services/session'
import { appSettings } from '@/settings'
import { useAccessStore } from '@/stores/access'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { useTabsStore } from '@/stores/tabs'

import { notFoundRoute, publicPaths, staticRoutes } from './routes'

NProgress.configure({ showSpinner: false })

const router = createRouter({
  history: createWebHistory(),
  routes: staticRoutes,
  scrollBehavior() {
    return { top: 0 }
  }
})

export function routeRedirect(redirect, fallback = DEFAULT_HOME_PATH) {
  if (!redirect || typeof redirect !== 'string') return fallback
  if (!redirect.startsWith('/') || redirect.startsWith('//')) return fallback
  if (
    [
      '/login',
      '/register',
      '/confirm-account',
      '/accept-invitation',
      '/invite',
      '/forgot-password',
      '/reset-password'
    ].some((path) => redirect.startsWith(path))
  )
    return fallback
  return redirect
}

export function isKnownRoutePath(path) {
  if (!path || typeof path !== 'string') return false
  const resolved = router.resolve(path)
  return resolved.matched.some((record) => record.name !== notFoundRoute.name)
}

export function resolveSessionTarget(redirect, fallback = DEFAULT_HOME_PATH) {
  const target = routeRedirect(redirect, fallback)
  if (isKnownRoutePath(target)) return target
  if (isKnownRoutePath(fallback)) return fallback
  return '/403'
}

async function ensureSession(to) {
  try {
    await initializeSession()
    const access = useAccessStore()
    if (to.redirectedFrom?.path === '/' && access.homePath && access.homePath !== to.path) {
      return { path: access.homePath, replace: true }
    }
    if (to.meta?.pageKey && !access.hasNavigation(to.meta.pageKey)) {
      return { path: '/403', replace: true }
    }
    if (to.meta?.iframeMenu && !access.hasNavigation(String(to.params.menuKey || ''))) {
      return { path: '/403', replace: true }
    }
    return true
  } catch (error) {
    console.error('[router] account loading failed', error)
    endSession()
    return {
      path: '/login',
      query: { redirect: routeRedirect(to.fullPath) },
      replace: true
    }
  }
}

router.beforeEach(async (to) => {
  if (useSettingsStore().showProgress) NProgress.start()
  const auth = useAuthStore()

  if (to.meta?.public || publicPaths.includes(to.path)) {
    if (auth.isLoggedIn && to.path === '/login') {
      try {
        await initializeSession()
        const homePath = useAccessStore().homePath || DEFAULT_HOME_PATH
        const target = resolveSessionTarget(to.query.redirect, homePath)
        useTabsStore().setSessionHome(homePath)
        return target
      } catch {
        endSession()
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

  return ensureSession(to)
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

configureAuthorizationSync({
  currentRevision: () => useAccessStore().revision,
  refresh: () => initializeSession({ force: true }),
  onRefreshed: async () => {
    const access = useAccessStore()
    const route = router.currentRoute.value
    if (route.meta?.pageKey && !access.hasNavigation(route.meta.pageKey)) {
      await router.replace(access.homePath || '/403')
    }
  }
})

export default router
