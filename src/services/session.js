import { getAuthContext } from '@/api/auth'
import { useAccessStore } from '@/stores/access'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { useTabsStore } from '@/stores/tabs'
import { useUserStore } from '@/stores/user'

export const DEFAULT_HOME_PATH = '/dashboard'

let profilePromise = null
let profileEpoch = 0

export async function initializeSession({ force = false } = {}) {
  const user = useUserStore()
  const access = useAccessStore()
  if (!force && user.profile && access.ready) return user.profile
  if (!force && profilePromise) return profilePromise

  if (force) profileEpoch += 1
  const epoch = profileEpoch
  profilePromise = getAuthContext()
    .then((context) => {
      if (epoch !== profileEpoch) return useUserStore().profile

      const profile = context?.identity || null
      access.applyContext(context)
      user.setProfile(profile)
      if (profile?.locale) useSettingsStore().setLocale(profile.locale)
      useTabsStore().setSessionHome(access.homePath || DEFAULT_HOME_PATH)
      return profile
    })
    .finally(() => {
      if (epoch === profileEpoch) profilePromise = null
    })
  return profilePromise
}

export function clearSession(profile = null) {
  profileEpoch += 1
  profilePromise = null
  useTabsStore().clear(DEFAULT_HOME_PATH)
  useAccessStore().clear()
  useUserStore().setProfile(profile)
}

export function beginSession(result) {
  clearSession(result?.user || null)
  return initializeSession({ force: true })
}

export function endSession() {
  clearSession()
  useAuthStore().clearAuth()
}
