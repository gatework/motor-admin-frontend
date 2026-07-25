import { ref } from 'vue'

import en from './locales/en'
import zhCN from './locales/zh-CN'

export const supportedLocales = ['zh-CN', 'en']
const messages = { 'zh-CN': zhCN, en }
const activeLocale = ref('zh-CN')

function lookup(source, key) {
  return key.split('.').reduce((value, part) => value?.[part], source)
}

function interpolate(value, params = {}) {
  return String(value).replace(/\{(\w+)\}/g, (_, key) => params[key] ?? `{${key}}`)
}

export function translate(key, fallbackOrParams, params = {}) {
  const fallback = typeof fallbackOrParams === 'string' ? fallbackOrParams : key
  const values = typeof fallbackOrParams === 'object' ? fallbackOrParams : params
  const value = lookup(messages[activeLocale.value], key) ?? lookup(messages.en, key) ?? fallback
  return interpolate(value, values)
}

export function useI18n() {
  return { t: translate, locale: activeLocale }
}

export function setI18nLocale(locale) {
  const next = supportedLocales.includes(locale) ? locale : 'zh-CN'
  activeLocale.value = next
  document.documentElement.lang = next
  return next
}

const i18n = {
  install(app) {
    app.config.globalProperties.$t = translate
  }
}

export default i18n
