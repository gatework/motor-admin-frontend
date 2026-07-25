import { defineStore } from 'pinia'
import { TinyColor } from '@ctrl/tinycolor'

import { colorPresets, defaultPreferences, settingsStorageKey } from '@/settings'
import { readJsonStorage, writeJsonStorage } from '@/utils/storage'
import { setI18nLocale, supportedLocales } from '@/i18n'

const DEFAULT_PRIMARY = defaultPreferences.primaryColor

export { colorPresets }

export const defaultSettings = defaultPreferences

function initialSettings() {
  return {
    ...defaultSettings,
    ...readJsonStorage(localStorage, settingsStorageKey, {}),
    version: defaultSettings.version
  }
}

function normalizeColor(value, fallback = DEFAULT_PRIMARY) {
  const color = new TinyColor(value || fallback)
  return color.isValid ? color.toHexString() : fallback
}

function applyPrimaryColor(value, target = document.documentElement) {
  const primary = normalizeColor(value)
  const color = new TinyColor(primary)
  target.style.setProperty('--primary-color', primary)
  target.style.setProperty('--el-color-primary', primary)
  target.style.setProperty('--el-color-primary-dark-2', color.darken(10).toHexString())
  ;[3, 5, 7, 8, 9].forEach((level) => {
    target.style.setProperty(
      `--el-color-primary-light-${level}`,
      color.mix('#ffffff', level * 10).toHexString()
    )
  })
  target.style.setProperty('--primary-soft-bg', color.mix('#ffffff', 90).toHexString())
}

export const useSettingsStore = defineStore('settings', {
  state: () => initialSettings(),
  getters: {
    isDark: (state) => state.theme === 'dark',
    isCompact: (state) => state.density === 'compact',
    elementSize: (state) =>
      ({ comfortable: 'large', compact: 'small' })[state.density] || 'default',
    isTopLayout: (state) => state.layoutMode === 'top',
    isMixLayout: (state) => state.layoutMode === 'mix',
    isSideLayout: (state) => state.layoutMode === 'side'
  },
  actions: {
    applySettings() {
      if (typeof document === 'undefined') return
      const root = document.documentElement
      root.dataset.theme = this.theme
      root.dataset.layout = this.layoutMode
      root.dataset.fixedHeader = String(Boolean(this.fixedHeader))
      root.classList.toggle('dark', this.isDark)
      root.dataset.density = this.density
      root.classList.toggle('compact', this.isCompact)
      root.classList.toggle('gray-mode', Boolean(this.grayMode))
      root.classList.toggle('color-weak-mode', Boolean(this.colorWeakMode))
      applyPrimaryColor(this.primaryColor, root)
    },
    persist() {
      const payload = Object.fromEntries(
        Object.keys(defaultSettings).map((key) => [key, this[key]])
      )
      writeJsonStorage(localStorage, settingsStorageKey, payload)
    },
    setTheme(theme) {
      this.theme = theme || defaultSettings.theme
      this.persist()
      this.applySettings()
    },
    setLocale(locale) {
      this.locale = supportedLocales.includes(locale) ? locale : defaultSettings.locale
      setI18nLocale(this.locale)
      this.persist()
    },
    toggleTheme() {
      this.setTheme(this.isDark ? 'light' : 'dark')
    },
    setPrimaryColor(color) {
      this.primaryColor = color || DEFAULT_PRIMARY
      this.persist()
      this.applySettings()
    },
    setLayoutMode(mode) {
      this.layoutMode = ['side', 'top', 'mix'].includes(mode) ? mode : defaultSettings.layoutMode
      this.persist()
      this.applySettings()
    },
    setTransitionName(name) {
      this.transitionName = ['fade', 'fade-slide', 'zoom-fade', 'none'].includes(name)
        ? name
        : defaultSettings.transitionName
      this.persist()
    },
    setTableSize(size) {
      this.tableSize = size || defaultSettings.tableSize
      this.persist()
    },
    setDensity(value) {
      this.density = ['comfortable', 'default', 'compact'].includes(value) ? value : 'default'
      this.persist()
      this.applySettings()
    },
    toggleTabs(value = !this.showTabs) {
      this.showTabs = value
      this.persist()
    },
    toggleGrayMode(value = !this.grayMode) {
      this.grayMode = value
      this.persist()
      this.applySettings()
    },
    toggleColorWeakMode(value = !this.colorWeakMode) {
      this.colorWeakMode = value
      this.persist()
      this.applySettings()
    },
    toggleSidebarUniqueOpened(value = !this.sidebarUniqueOpened) {
      this.sidebarUniqueOpened = value
      this.persist()
    },
    toggleBreadcrumb(value = !this.showBreadcrumb) {
      this.showBreadcrumb = value
      this.persist()
    },
    toggleGlobalSearch(value = !this.showGlobalSearch) {
      this.showGlobalSearch = value
      this.persist()
    },
    toggleFullscreen(value = !this.showFullscreen) {
      this.showFullscreen = value
      this.persist()
    },
    toggleFixedHeader(value = !this.fixedHeader) {
      this.fixedHeader = value
      this.persist()
      this.applySettings()
    },
    toggleLogo(value = !this.showLogo) {
      this.showLogo = value
      this.persist()
    },
    toggleFooter(value = !this.showFooter) {
      this.showFooter = value
      this.persist()
    },
    toggleDynamicTitle(value = !this.dynamicTitle) {
      this.dynamicTitle = value
      this.persist()
    },
    toggleProgress(value = !this.showProgress) {
      this.showProgress = value
      this.persist()
    },
    resetSettings() {
      Object.assign(this, { ...defaultSettings })
      this.persist()
      this.applySettings()
    }
  }
})
