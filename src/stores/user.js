import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
  state: () => ({
    profile: null
  }),
  getters: {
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
