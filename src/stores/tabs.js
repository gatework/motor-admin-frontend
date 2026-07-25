import { defineStore } from 'pinia'

import { readJsonStorage, writeJsonStorage } from '@/utils/storage'

const SESSION_KEY = 'motor-admin-tabs-session'
const PINNED_KEY = 'motor-admin-pinned-tabs'
const DEFAULT_HOME_PATH = '/dashboard'

function uniqueTabs(tabs) {
  const seen = new Set()
  return tabs.filter((tab) => {
    if (!tab?.fullPath || seen.has(tab.fullPath)) return false
    seen.add(tab.fullPath)
    return true
  })
}

function activeOrFirst(tabs, activePath, homePath = DEFAULT_HOME_PATH) {
  return activePath && tabs.some((tab) => tab.fullPath === activePath)
    ? activePath
    : tabs[0]?.fullPath || homePath
}

function initialState() {
  const pinnedTabs = readJsonStorage(localStorage, PINNED_KEY, []) || []
  const session = readJsonStorage(sessionStorage, SESSION_KEY, {}) || {}
  const homePath = session.homePath || DEFAULT_HOME_PATH
  const tabs = uniqueTabs([...pinnedTabs, ...(session.tabs || [])])
  return {
    tabs,
    homePath,
    activePath: activeOrFirst(tabs, session.activePath, homePath),
    refreshKey: 0
  }
}

export const useTabsStore = defineStore('tabs', {
  state: () => initialState(),
  getters: {
    cachedComponentNames: (state) => [
      ...new Set(
        state.tabs.filter((tab) => tab.keepAlive && tab.cacheName).map((tab) => tab.cacheName)
      )
    ],
    activeTab: (state) => state.tabs.find((tab) => tab.fullPath === state.activePath)
  },
  actions: {
    clear(homePath = DEFAULT_HOME_PATH) {
      this.tabs = []
      this.homePath = homePath || DEFAULT_HOME_PATH
      this.activePath = this.homePath
      this.refreshKey = 0
      this.persist()
    },
    setSessionHome(homePath = DEFAULT_HOME_PATH) {
      this.homePath = homePath || DEFAULT_HOME_PATH
      this.activePath = activeOrFirst(this.tabs, this.activePath, this.homePath)
      this.persist()
    },
    addTab(route) {
      if (route.meta?.hideInTab) return
      const tab = {
        path: route.path,
        fullPath: route.fullPath,
        title: route.meta?.title || route.name || route.path,
        affixTab: Boolean(route.meta?.affixTab),
        pinned: Boolean(route.meta?.affixTab),
        keepAlive: Boolean(route.meta?.keepAlive),
        cacheName: route.meta?.cacheName || route.name
      }
      if (!this.tabs.some((item) => item.fullPath === tab.fullPath)) this.tabs.push(tab)
      this.activePath = tab.fullPath
      this.persist()
    },
    closeTab(fullPath) {
      const index = this.tabs.findIndex(
        (tab) => tab.fullPath === fullPath && !tab.affixTab && !tab.pinned
      )
      if (index >= 0) this.tabs.splice(index, 1)
      if (this.activePath === fullPath) {
        this.activePath = this.tabs[Math.max(0, index - 1)]?.fullPath || this.homePath
      }
      this.persist()
    },
    closeCurrent() {
      this.closeTab(this.activePath)
    },
    closeOthers(fullPath) {
      this.tabs = this.tabs.filter((tab) => tab.affixTab || tab.pinned || tab.fullPath === fullPath)
      this.activePath = activeOrFirst(this.tabs, fullPath, this.homePath)
      this.persist()
    },
    closeLeft(fullPath) {
      const index = this.tabs.findIndex((tab) => tab.fullPath === fullPath)
      if (index < 0) return
      this.tabs = this.tabs.filter(
        (tab, tabIndex) => tab.affixTab || tab.pinned || tabIndex >= index
      )
      this.activePath = activeOrFirst(
        this.tabs,
        this.tabs.some((tab) => tab.fullPath === this.activePath) ? this.activePath : fullPath,
        this.homePath
      )
      this.persist()
    },
    closeRight(fullPath) {
      const index = this.tabs.findIndex((tab) => tab.fullPath === fullPath)
      if (index < 0) return
      this.tabs = this.tabs.filter(
        (tab, tabIndex) => tab.affixTab || tab.pinned || tabIndex <= index
      )
      this.activePath = activeOrFirst(
        this.tabs,
        this.tabs.some((tab) => tab.fullPath === this.activePath) ? this.activePath : fullPath,
        this.homePath
      )
      this.persist()
    },
    closeAll() {
      this.tabs = uniqueTabs(this.tabs.filter((tab) => tab.affixTab || tab.pinned))
      this.activePath = activeOrFirst(this.tabs, this.homePath, this.homePath)
      this.persist()
    },
    togglePinned(fullPath) {
      const tab = this.tabs.find((item) => item.fullPath === fullPath)
      if (!tab || tab.affixTab) return
      tab.pinned = !tab.pinned
      this.persist()
    },
    moveTab(oldIndex, newIndex) {
      if (
        oldIndex === newIndex ||
        oldIndex < 0 ||
        newIndex < 0 ||
        oldIndex >= this.tabs.length ||
        newIndex >= this.tabs.length
      ) {
        return
      }
      const [tab] = this.tabs.splice(oldIndex, 1)
      this.tabs.splice(newIndex, 0, tab)
      this.persist()
    },
    retainValid(isValid) {
      this.tabs = uniqueTabs(this.tabs.filter((tab) => isValid(tab)))
      this.activePath = activeOrFirst(this.tabs, this.activePath, this.homePath)
      this.persist()
    },
    refresh() {
      this.refreshKey += 1
    },
    persist() {
      writeJsonStorage(sessionStorage, SESSION_KEY, {
        tabs: this.tabs,
        activePath: this.activePath,
        homePath: this.homePath
      })
      writeJsonStorage(
        localStorage,
        PINNED_KEY,
        this.tabs.filter((tab) => tab.affixTab || tab.pinned)
      )
    }
  }
})
