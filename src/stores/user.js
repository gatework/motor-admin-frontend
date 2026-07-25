import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
  state: () => ({
    profile: null
  }),
  getters: {
    roles: (state) => state.profile?.roles || [],
    activeRole: (state) => state.profile?.activeRole || null,
    availableRoles: (state) => state.profile?.availableRoles || [],
    department: (state) => state.profile?.department || null,
    homePath: (state) => state.profile?.homePath || '/dashboard',
    isImpersonating: (state) => Boolean(state.profile?.impersonation),
    actor: (state) => state.profile?.actor || null,
    displayName: (state) => state.profile?.name || state.profile?.username || ''
  },
  actions: {
    setProfile(profile) {
      this.profile = profile
    },
    clear() {
      this.profile = null
    }
  }
})
