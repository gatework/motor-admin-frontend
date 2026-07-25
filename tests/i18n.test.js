import { describe, expect, it } from 'vitest'

import { setI18nLocale, translate } from '@/i18n'

describe('i18n runtime', () => {
  it('switches between supported locales and updates the document language', () => {
    setI18nLocale('en')
    expect(translate('routes.requestLogs')).toBe('Request logs')
    expect(document.documentElement.lang).toBe('en')

    setI18nLocale('zh-CN')
    expect(translate('routes.requestLogs')).toBe('请求日志')
    expect(document.documentElement.lang).toBe('zh-CN')
  })

  it('uses the caller fallback for an unknown key', () => {
    expect(translate('unknown.message', 'Fallback message')).toBe('Fallback message')
  })
})
