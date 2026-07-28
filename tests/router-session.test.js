import { describe, expect, it } from 'vitest'

import { isKnownRoutePath, resolveSessionTarget, routeRedirect } from '@/router'

describe('session route targets', () => {
  it('rejects unsafe or auth-page redirects', () => {
    expect(routeRedirect('//example.test', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('https://example.test/admin', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/login?redirect=/system/user', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/register', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/forgot-password', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/reset-password#token=secret', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/invite#token=secret', '/dashboard')).toBe('/dashboard')
    expect(routeRedirect('/system/users', '/dashboard')).toBe('/system/users')
  })

  it('falls back to the static home path when redirect target is unknown', () => {
    expect(isKnownRoutePath('/dashboard')).toBe(true)
    expect(resolveSessionTarget('/missing-page', '/dashboard')).toBe('/dashboard')
  })

  it('keeps application and account routes available as session targets', () => {
    expect(isKnownRoutePath('/system/users')).toBe(true)
    expect(isKnownRoutePath('/account/profile')).toBe(true)
    expect(resolveSessionTarget('/account/profile', '/dashboard')).toBe('/account/profile')
  })
})
