import { afterEach, describe, expect, it } from 'vitest'

import router, { isKnownRoutePath, resolveSessionTarget, routeRedirect } from '@/router'

const dynamicRouteName = 'DashboardPageTest'

afterEach(() => {
  if (router.hasRoute(dynamicRouteName)) router.removeRoute(dynamicRouteName)
})

describe('session route targets', () => {
  it('rejects unsafe or auth-page redirects', () => {
    expect(routeRedirect('//example.test', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('https://example.test/admin', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/login?redirect=/system/user', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/register', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/forgot-password', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/reset-password#token=secret', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/invite#token=secret', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/system/user', '/dashboard')).toBe('/system/user')
  })

  it('falls back to the role-aware home path when redirect target is unknown', () => {
    router.addRoute('Root', {
      path: '/dashboard',
      name: dynamicRouteName,
      component: { template: '<div />' }
    })

    expect(isKnownRoutePath('/dashboard')).toBe(true)
    expect(resolveSessionTarget('/missing-page', '/dashboard')).toBe('/dashboard')
  })

  it('keeps static account routes available as valid session targets', () => {
    expect(isKnownRoutePath('/account/profile')).toBe(true)
    expect(resolveSessionTarget('/account/profile', '/dashboard')).toBe('/account/profile')
  })
})
